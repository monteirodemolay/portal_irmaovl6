import type { AuthContext } from '../../../shared/auth-context';
import { hasPermission } from '../../../shared/auth-context';
import type { IClock, IIdGenerator } from '../../../shared/ports';
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
  err,
  ok,
  type Result,
} from '../../../shared/result';
import type { Member } from '../../membership/entities/member.entity';
import type { IMemberRepository } from '../../membership/repositories/member.repository';
import type { IBoardTermRepository } from '../../governance/repositories/board-term.repository';
import type { IBoardPositionAssignmentRepository } from '../../governance/repositories/board-position-assignment.repository';
import type {
  MemberPublication,
  PublicationSiteReview,
} from '../entities/member-publication.entity';
import type { IMemberPublicationRepository } from '../repositories/member-publication.repository';
import {
  PUBLICATION_LIMITS,
  canViewPublicationInPortal,
  cleanPublicationInput,
  isPublicationAuthor,
  isPublicationOnPublicSite,
  publicationContentHash,
  publicationSlug,
  type MemberPublicationInput,
  type PublicationViewer,
} from '../lib/member-publication-rules';

export interface MemberPublicationDeps {
  memberPublicationRepository: IMemberPublicationRepository;
  memberRepository: IMemberRepository;
  boardTermRepository: IBoardTermRepository;
  boardPositionAssignmentRepository: IBoardPositionAssignmentRepository;
  clock: IClock;
  idGenerator: IIdGenerator;
}

const SITE_VAZIO: PublicationSiteReview = {
  status: 'nenhum',
  pedidoEm: null,
  decididoEm: null,
  decididoPor: null,
  motivo: null,
  hashAprovado: null,
};

/** Secretaria e Administração: lançam em nome de um Irmão e ocultam. */
export function canModeratePublications(ctx: AuthContext): boolean {
  return hasPermission(ctx, 'memberCentral:manage');
}

async function ownMember(deps: MemberPublicationDeps, ctx: AuthContext): Promise<Member | null> {
  const member = await deps.memberRepository.findByUserId(ctx.tenantId, ctx.uid);
  return member && !member.deletedAt && member.tenantId === ctx.tenantId ? member : null;
}

export async function resolvePublicationViewer(
  deps: Pick<MemberPublicationDeps, 'memberRepository'>,
  ctx: AuthContext,
): Promise<PublicationViewer> {
  const member = await deps.memberRepository.findByUserId(ctx.tenantId, ctx.uid);
  const valido = member && !member.deletedAt && member.tenantId === ctx.tenantId;
  return {
    memberId: valido ? member.id : null,
    grau: valido ? member.grau : null,
    podeModerar: canModeratePublications(ctx),
  };
}

/**
 * Quem aprova o site (Luís, 21/12/2026): o Venerável Mestre da Gestão
 * vigente ou a Administração (`tenant:manage`, que o perfil do Venerável
 * não tem). Um sim basta.
 */
export async function canApprovePublicationSite(
  deps: Pick<
    MemberPublicationDeps,
    'boardTermRepository' | 'boardPositionAssignmentRepository' | 'memberRepository'
  >,
  ctx: AuthContext,
): Promise<boolean> {
  if (hasPermission(ctx, 'tenant:manage')) return true;
  const term = await deps.boardTermRepository.findActive(ctx.tenantId);
  if (!term) return false;
  const assignment = await deps.boardPositionAssignmentRepository.findByGestaoAndCargo(
    term.id,
    'veneravel_mestre',
  );
  if (!assignment) return false;
  const member = await deps.memberRepository.findById(assignment.memberId);
  return Boolean(
    member && member.tenantId === ctx.tenantId && !member.deletedAt && member.userId === ctx.uid,
  );
}

async function uniqueSlug(
  repo: IMemberPublicationRepository,
  tenantId: string,
  titulo: string,
  id: string,
): Promise<string> {
  const base = publicationSlug(titulo);
  const usados = new Set(
    (await repo.listByTenant(tenantId)).filter((p) => p.id !== id).map((p) => p.slug),
  );
  let slug = base;
  let n = 2;
  while (usados.has(slug)) slug = `${base}-${n++}`;
  return slug;
}

export interface SavePublicationCommand {
  id?: string | null;
  input: MemberPublicationInput;
  /** true: Salvar e publicar (ou enviar para aprovação). false: rascunho. */
  publicar: boolean;
  /** Só na Gestão: lançar em nome deste Irmão. */
  autorMemberId?: string | null;
}

export interface SavePublicationResult {
  publication: MemberPublication;
  /** Entrou agora na fila do site. */
  pediuSite: boolean;
}

export class SaveMemberPublicationUseCase {
  constructor(private readonly deps: MemberPublicationDeps) {}

  async execute(
    ctx: AuthContext,
    cmd: SavePublicationCommand,
  ): Promise<Result<SavePublicationResult>> {
    const moderador = canModeratePublications(ctx);
    const repo = this.deps.memberPublicationRepository;
    const existente = cmd.id ? await repo.findById(cmd.id) : null;
    if (cmd.id && (!existente || existente.tenantId !== ctx.tenantId || existente.deletedAt)) {
      return err(new NotFoundError('Publicação', cmd.id));
    }

    let autor: Member | null;
    let lancadoPor: MemberPublication['lancadoPor'];
    if (cmd.autorMemberId) {
      if (!moderador) return err(new ForbiddenError('memberCentral:manage'));
      autor = await this.deps.memberRepository.findById(cmd.autorMemberId);
      if (!autor || autor.tenantId !== ctx.tenantId || autor.deletedAt) {
        return err(new NotFoundError('Member', cmd.autorMemberId));
      }
      lancadoPor = 'gestao';
    } else if (existente) {
      const proprio = await ownMember(this.deps, ctx);
      if (!moderador && existente.autorMemberId !== proprio?.id) {
        return err(new ForbiddenError('memberPublication:update'));
      }
      autor = await this.deps.memberRepository.findById(existente.autorMemberId);
      lancadoPor = existente.lancadoPor;
    } else {
      if (!hasPermission(ctx, 'memberCentral:update')) {
        return err(new ForbiddenError('memberCentral:update'));
      }
      autor = await ownMember(this.deps, ctx);
      if (!autor) {
        return err(new ValidationError('Seu login ainda não está ligado a um cadastro de Irmão.'));
      }
      lancadoPor = 'autor';
    }
    if (!autor) return err(new NotFoundError('Member', existente?.autorMemberId ?? ''));

    const limpo = cleanPublicationInput(cmd.input);
    if (!limpo.ok) return limpo;
    const dados = limpo.value;

    // Coautores da Loja: só cadastros desta Loja, sem repetir o autor.
    const coautores: string[] = [];
    for (const id of dados.coautoresMemberIds) {
      if (id === autor.id) continue;
      const membro = await this.deps.memberRepository.findById(id);
      if (membro && membro.tenantId === ctx.tenantId && !membro.deletedAt) coautores.push(id);
    }

    const now = this.deps.clock.now();
    const id = existente?.id ?? this.deps.idGenerator.next();
    const slug =
      existente && existente.titulo === dados.titulo
        ? existente.slug
        : await uniqueSlug(repo, ctx.tenantId, dados.titulo, id);
    const situacao = cmd.publicar ? 'publicado' : 'rascunho';
    const conteudo = { ...dados, coautoresMemberIds: coautores };
    const hash = publicationContentHash(conteudo);

    const anterior = existente?.site ?? SITE_VAZIO;
    let site: PublicationSiteReview;
    let pediuSite = false;
    if (dados.visibilidade === 'site' && cmd.publicar) {
      if (anterior.status === 'aprovado' && anterior.hashAprovado === hash) {
        site = anterior;
      } else if (anterior.status === 'aguardando') {
        site = anterior;
      } else {
        site = { ...SITE_VAZIO, status: 'aguardando', pedidoEm: now };
        pediuSite = true;
      }
    } else if (dados.visibilidade === 'site') {
      // Rascunho com pedido de site: o pedido só sai quando publicar.
      site = anterior.status === 'devolvido' ? anterior : { ...SITE_VAZIO };
    } else {
      site = anterior.status === 'devolvido' ? anterior : { ...SITE_VAZIO };
    }

    const publication: MemberPublication = {
      ...conteudo,
      id,
      tenantId: ctx.tenantId,
      autorMemberId: autor.id,
      slug,
      situacao,
      publicadoEm: cmd.publicar
        ? (existente?.publicadoEm ?? now)
        : (existente?.publicadoEm ?? null),
      site,
      lancadoPor,
      createdAt: existente?.createdAt ?? now,
      createdBy: existente?.createdBy ?? ctx.uid,
      updatedAt: now,
      updatedBy: ctx.uid,
      deletedAt: null,
      status: situacao === 'publicado' ? 'active' : 'draft',
      ativo: true,
    };
    if (existente) await repo.update(publication);
    else await repo.create(publication);
    return ok({ publication, pediuSite });
  }
}

export class DecidePublicationSiteUseCase {
  constructor(private readonly deps: MemberPublicationDeps) {}

  async execute(
    ctx: AuthContext,
    id: string,
    decisao: 'aprovar' | 'devolver',
    motivo?: string | null,
  ): Promise<Result<MemberPublication>> {
    if (!(await canApprovePublicationSite(this.deps, ctx))) {
      return err(new ForbiddenError('memberPublication:approveSite'));
    }
    const pub = await this.deps.memberPublicationRepository.findById(id);
    if (!pub || pub.tenantId !== ctx.tenantId || pub.deletedAt) {
      return err(new NotFoundError('Publicação', id));
    }
    if (pub.visibilidade !== 'site' || pub.site.status !== 'aguardando') {
      return err(new ValidationError('Esta publicação não está aguardando o sim para o site.'));
    }
    const now = this.deps.clock.now();
    let atualizada: MemberPublication;
    if (decisao === 'aprovar') {
      if (pub.estante === 'maconico' && !pub.semConteudoReservado) {
        return err(new ValidationError('Falta a confirmação do autor sobre conteúdo reservado.'));
      }
      atualizada = {
        ...pub,
        site: {
          ...pub.site,
          status: 'aprovado',
          decididoEm: now,
          decididoPor: ctx.uid,
          motivo: null,
          hashAprovado: publicationContentHash(pub),
        },
        updatedAt: now,
        updatedBy: ctx.uid,
      };
    } else {
      const texto = (motivo ?? '').trim().slice(0, PUBLICATION_LIMITS.motivo);
      if (!texto) return err(new ValidationError('Escreva o motivo para o autor.'));
      // Devolvida, continua para os Irmãos, como o autor escolheu no Portal.
      atualizada = {
        ...pub,
        visibilidade: 'irmaos',
        site: {
          ...pub.site,
          status: 'devolvido',
          decididoEm: now,
          decididoPor: ctx.uid,
          motivo: texto,
          hashAprovado: null,
        },
        updatedAt: now,
        updatedBy: ctx.uid,
      };
    }
    await this.deps.memberPublicationRepository.update(atualizada);
    return ok(atualizada);
  }
}

export class SetPublicationSituationUseCase {
  constructor(private readonly deps: MemberPublicationDeps) {}

  /** Encerrar tira do ar sem apagar; Publicado volta. Autor ou moderação. */
  async execute(
    ctx: AuthContext,
    id: string,
    acao: 'encerrar' | 'reabrir' | 'excluir',
  ): Promise<Result<MemberPublication>> {
    const pub = await this.deps.memberPublicationRepository.findById(id);
    if (!pub || pub.tenantId !== ctx.tenantId || pub.deletedAt) {
      return err(new NotFoundError('Publicação', id));
    }
    const proprio = await ownMember(this.deps, ctx);
    if (!canModeratePublications(ctx) && pub.autorMemberId !== proprio?.id) {
      return err(new ForbiddenError('memberPublication:update'));
    }
    const now = this.deps.clock.now();
    const base = { ...pub, updatedAt: now, updatedBy: ctx.uid };
    const atualizada: MemberPublication =
      acao === 'excluir'
        ? { ...base, deletedAt: now, ativo: false, status: 'archived' }
        : acao === 'encerrar'
          ? { ...base, situacao: 'encerrado', status: 'inactive' }
          : {
              ...base,
              situacao: 'publicado',
              status: 'active',
              publicadoEm: pub.publicadoEm ?? now,
            };
    await this.deps.memberPublicationRepository.update(atualizada);
    return ok(atualizada);
  }
}

/** Leituras do Portal, sempre filtradas pelo grau do cadastro. */
export class ListMemberPublicationsUseCase {
  constructor(private readonly deps: MemberPublicationDeps) {}

  async forPortal(ctx: AuthContext): Promise<MemberPublication[]> {
    const viewer = await resolvePublicationViewer(this.deps, ctx);
    const todas = await this.deps.memberPublicationRepository.listByTenant(ctx.tenantId);
    return todas.filter((p) => p.situacao === 'publicado' && canViewPublicationInPortal(p, viewer));
  }

  async byMember(ctx: AuthContext, memberId: string): Promise<MemberPublication[]> {
    const viewer = await resolvePublicationViewer(this.deps, ctx);
    const doIrmao = await this.deps.memberPublicationRepository.listByMember(
      ctx.tenantId,
      memberId,
    );
    const proprio = viewer.memberId === memberId;
    return doIrmao.filter(
      (p) => (proprio || p.situacao === 'publicado') && canViewPublicationInPortal(p, viewer),
    );
  }

  /** Minhas publicações: todas as situações, para o autor. */
  async own(ctx: AuthContext): Promise<MemberPublication[]> {
    const member = await ownMember(this.deps, ctx);
    if (!member) return [];
    return (
      await this.deps.memberPublicationRepository.listByMember(ctx.tenantId, member.id)
    ).filter((p) => p.autorMemberId === member.id || p.coautoresMemberIds.includes(member.id));
  }

  async get(ctx: AuthContext, id: string): Promise<Result<MemberPublication>> {
    const pub = await this.deps.memberPublicationRepository.findById(id);
    if (!pub || pub.tenantId !== ctx.tenantId) return err(new NotFoundError('Publicação', id));
    const viewer = await resolvePublicationViewer(this.deps, ctx);
    if (!canViewPublicationInPortal(pub, viewer)) return err(new NotFoundError('Publicação', id));
    return ok(pub);
  }

  /** Fila do site e lista completa da Gestão. */
  async forManagement(ctx: AuthContext): Promise<{
    podeAprovar: boolean;
    podeModerar: boolean;
    pendentes: MemberPublication[];
    todas: MemberPublication[];
  }> {
    const podeAprovar = await canApprovePublicationSite(this.deps, ctx);
    const podeModerar = canModeratePublications(ctx);
    if (!podeAprovar && !podeModerar) throw new ForbiddenError('memberPublication:manage');
    const todas = await this.deps.memberPublicationRepository.listByTenant(ctx.tenantId);
    return {
      podeAprovar,
      podeModerar,
      pendentes: todas.filter(
        (p) =>
          p.situacao === 'publicado' && p.visibilidade === 'site' && p.site.status === 'aguardando',
      ),
      todas: podeModerar ? todas : [],
    };
  }
}

/** Site público: sem sessão, só o que foi aprovado. */
export class ListPublicSitePublicationsUseCase {
  constructor(private readonly deps: Pick<MemberPublicationDeps, 'memberPublicationRepository'>) {}

  async list(tenantId: string): Promise<MemberPublication[]> {
    const todas = await this.deps.memberPublicationRepository.listByTenant(tenantId);
    return todas.filter(isPublicationOnPublicSite);
  }

  async bySlug(tenantId: string, slug: string): Promise<MemberPublication | null> {
    const pub = await this.deps.memberPublicationRepository.findBySlug(tenantId, slug);
    return pub && isPublicationOnPublicSite(pub) ? pub : null;
  }
}

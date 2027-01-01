import type { AuthContext } from '../../../shared/auth-context';
import { requirePermission } from '../../../shared/auth-context';
import type { IClock } from '../../../shared/ports';
import {
  ForbiddenError,
  NotFoundError,
  err,
  ok,
  ValidationError,
  type Result,
} from '../../../shared/result';
import type { Member } from '../../membership/entities/member.entity';
import type { IMemberRepository } from '../../membership/repositories/member.repository';
import type { IMemberTitleRepository } from '../../honors/repositories/member-title.repository';
import type { PublicBiography } from '../entities/public-biography.entity';
import type { IPublicBiographyRepository } from '../repositories/public-biography.repository';
import {
  cleanPublicBiographyInput,
  EMPTY_FAMILY_MEMORY,
  FULL_PUBLIC_BIOGRAPHY_VISIBILITY,
  publicBiographySlug,
  type PublicBiographyInput,
} from '../lib/public-biography-rules';

export interface SavePublicBiographyDeps {
  publicBiographyRepository: IPublicBiographyRepository;
  memberRepository: IMemberRepository;
  memberTitleRepository: IMemberTitleRepository;
  clock: IClock;
}

/** Biografia pública é de todo Mestre Instalado (Luís, 20/12/2026). */
export async function isMestreInstalado(
  repo: IMemberTitleRepository,
  tenantId: string,
  memberId: string,
): Promise<boolean> {
  const titulos = await repo.listByMemberId(tenantId, memberId);
  return titulos.some((titulo) => titulo.titulo === 'mestre_instalado' && !titulo.deletedAt);
}

/** Endereço único: se outro Irmão já usa o mesmo nome, ganha um número. */
export async function uniquePublicBiographySlug(
  repo: IPublicBiographyRepository,
  tenantId: string,
  member: Pick<Member, 'id' | 'nomeCompleto'>,
): Promise<string> {
  const base = publicBiographySlug(member.nomeCompleto);
  const usados = new Set(
    (await repo.listByTenant(tenantId))
      .filter((bio) => bio.memberId !== member.id)
      .map((bio) => bio.slug),
  );
  let slug = base;
  let contador = 2;
  while (usados.has(slug)) slug = `${base}-${contador++}`;
  return slug;
}

export function newPublicBiography(
  ctx: AuthContext,
  member: Pick<Member, 'id' | 'tenantId'>,
  slug: string,
  now: Date,
): PublicBiography {
  return {
    id: member.id,
    tenantId: member.tenantId,
    memberId: member.id,
    slug,
    mostrar: { ...FULL_PUBLIC_BIOGRAPHY_VISIBILITY },
    abertura: null,
    cidadeNatal: null,
    lemaGestao: null,
    marcoGestao: null,
    realizacoes: null,
    servicosComunidade: null,
    obras: null,
    quemSou: null,
    gestaoDeixou: null,
    palavraFutura: null,
    memoria: { ...EMPTY_FAMILY_MEMORY },
    fontes: null,
    situacaoPublicacao: 'rascunho',
    publicadoEm: null,
    ultimaEdicaoPor: 'administracao',
    createdAt: now,
    updatedAt: now,
    createdBy: ctx.uid,
    updatedBy: ctx.uid,
    deletedAt: null,
    status: 'active',
    ativo: true,
  };
}

/**
 * Grava a Biografia pública. Dois caminhos (respostas de Luís, 20/12/2026):
 * - `irmao`: o próprio Mestre Instalado vivo escreve e publica sozinho, sem
 *   aprovação; a mudança fica na Auditoria.
 * - `administracao`: quem tem `member:update` (Administração e Venerável)
 *   escreve ou corrige a de qualquer Irmão, inclusive de quem partiu; a
 *   gravação da Administração já é a aprovação.
 */
export class SavePublicBiographyUseCase {
  constructor(private readonly deps: SavePublicBiographyDeps) {}

  async execute(
    ctx: AuthContext,
    input: PublicBiographyInput,
    alvo: { modo: 'irmao' } | { modo: 'administracao'; memberId: string },
  ): Promise<Result<PublicBiography>> {
    let member: Member | null;
    if (alvo.modo === 'administracao') {
      requirePermission(ctx, 'member:update');
      member = await this.deps.memberRepository.findById(alvo.memberId);
      if (!member || member.tenantId !== ctx.tenantId || member.deletedAt) {
        return err(new NotFoundError('Member', alvo.memberId));
      }
    } else {
      member = await this.deps.memberRepository.findByUserId(ctx.tenantId, ctx.uid);
      if (!member || member.deletedAt) {
        return err(new ValidationError('Seu login ainda não está ligado a um cadastro de Irmão.'));
      }
      if (member.situacao === 'falecido') return err(new ForbiddenError('publicBiography:self'));
      if (!(await isMestreInstalado(this.deps.memberTitleRepository, ctx.tenantId, member.id))) {
        return err(new ValidationError('A Biografia pública é dos Mestres Instalados.'));
      }
    }

    const cleaned = cleanPublicBiographyInput(input);
    if (!cleaned.ok) return cleaned;
    const now = this.deps.clock.now();
    const existente = await this.deps.publicBiographyRepository.findByMemberId(
      ctx.tenantId,
      member.id,
    );
    const atual =
      existente ??
      newPublicBiography(
        ctx,
        member,
        await uniquePublicBiographySlug(this.deps.publicBiographyRepository, ctx.tenantId, member),
        now,
      );

    const biography: PublicBiography = {
      ...atual,
      ...cleaned.value,
      // O próprio Irmão não mexe na memória escrita pela família ou pela Loja.
      memoria: alvo.modo === 'irmao' ? atual.memoria : cleaned.value.memoria,
      situacaoPublicacao: input.publicar ? 'publicado' : 'rascunho',
      publicadoEm: input.publicar ? (atual.publicadoEm ?? now) : null,
      ultimaEdicaoPor: alvo.modo,
      updatedAt: now,
      updatedBy: ctx.uid,
    };
    if (existente) await this.deps.publicBiographyRepository.update(biography);
    else await this.deps.publicBiographyRepository.create(biography);
    return ok(biography);
  }
}

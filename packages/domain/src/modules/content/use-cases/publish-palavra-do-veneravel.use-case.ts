import type { AuthContext } from '../../../shared/auth-context';
import { hasPermission } from '../../../shared/auth-context';
import type { IClock, IIdGenerator } from '../../../shared/ports';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ok,
  err,
  type Result,
} from '../../../shared/result';
import type { IBoardPositionAssignmentRepository } from '../../governance/repositories/board-position-assignment.repository';
import type { IBoardTermRepository } from '../../governance/repositories/board-term.repository';
import type { IMemberRepository } from '../../membership/repositories/member.repository';
import { PALAVRA_DO_VENERAVEL_CATEGORIA, type News } from '../entities/news.entity';
import type { INewsRepository } from '../repositories/news.repository';

export interface PublishPalavraDoVeneravelDeps {
  newsRepository: INewsRepository;
  boardTermRepository: IBoardTermRepository;
  boardPositionAssignmentRepository: IBoardPositionAssignmentRepository;
  memberRepository: IMemberRepository;
  clock: IClock;
  idGenerator: IIdGenerator;
}

export interface PublishPalavraDoVeneravelInput {
  /** Rascunho ou palavra existente sendo editada; ausente cria uma nova. */
  id?: string | null;
  titulo: string;
  subtitulo: string | null;
  slug: string;
  imagemCapaUrl: string | null;
  conteudoHtml: string;
  /** true publica na hora; false salva como rascunho (ou agendada). */
  publicar: boolean;
  /**
   * Data/hora futura para entrar no ar sozinha. Com agendamento, a
   * palavra fica aguardando (`publicado` false) até vencer; a rotina de
   * publicação agendada publica no Portal e sincroniza o Wix. Sem
   * evento vinculado: a Palavra nunca depende de acontecimento.
   */
  agendadoPara?: Date | null;
  /** Member.id do assinante na Gestão vigente (Venerável ou substituto). */
  assinanteMemberId?: string | null;
}

/**
 * Publicação da Palavra do Venerável pelo acesso próprio do Venerável.
 *
 * Cargo institucional e papel de acesso são conceitos separados no Portal:
 * o Venerável Mestre pode ser apenas `membro` no RBAC, sem `news:create`.
 * Por isso a autorização aqui é pelo cargo na Gestão vigente, resolvido a
 * cada publicação, e não por permissão de notícias. A Administração da Loja
 * (`news:manage`) também pode publicar, para apoiar ou corrigir. Nenhum
 * outro Irmão consegue, e este caminho só escreve na categoria da Palavra.
 * A Palavra é sempre pública: ao publicar, vai para o Portal do Irmão e
 * para a página pública do Wix, sem marcação nem aprovação extra. Só o
 * rascunho fica aguardando, até ele publicar.
 * nunca em Notícias nem em qualquer outra área da Administração.
 */
export class PublishPalavraDoVeneravelUseCase {
  constructor(private readonly deps: PublishPalavraDoVeneravelDeps) {}

  async execute(
    ctx: AuthContext,
    input: PublishPalavraDoVeneravelInput,
  ): Promise<Result<News>> {
    if (!(await this.podePublicar(ctx))) {
      return err(new ForbiddenError('palavra-do-veneravel:publish'));
    }

    const now = this.deps.clock.now();
    const agendadoPara =
      input.agendadoPara && input.agendadoPara.getTime() > now.getTime()
        ? input.agendadoPara
        : null;
    const publicarAgora = input.publicar && !agendadoPara;

    if (input.id) {
      const current = await this.deps.newsRepository.findById(input.id);
      if (!current || current.tenantId !== ctx.tenantId || current.deletedAt) {
        return err(new NotFoundError('Palavra do Venerável', input.id));
      }
      if (current.categoria !== PALAVRA_DO_VENERAVEL_CATEGORIA) {
        return err(
          new ConflictError('Este registro não é uma Palavra do Venerável.'),
        );
      }
      // Rascunho/agendada ainda não tem endereço público: o slug acompanha
      // a data escolhida (hoje ou a do agendamento). Já publicada, mantém.
      if (!current.publicado && input.slug !== current.slug) {
        const slugTaken = await this.deps.newsRepository.existsBySlug(
          ctx.tenantId,
          input.slug,
        );
        if (slugTaken) {
          return err(
            new ConflictError(
              'Já existe uma Palavra do Venerável com esta data. Edite a existente ou escolha outra data.',
            ),
          );
        }
      }
      const updated: News = {
        ...current,
        titulo: input.titulo,
        subtitulo: input.subtitulo,
        slug: current.publicado ? current.slug : input.slug,
        imagemCapaUrl: input.imagemCapaUrl,
        conteudoHtml: input.conteudoHtml,
        categoria: PALAVRA_DO_VENERAVEL_CATEGORIA,
        destaque: false,
        destaquePrincipal: false,
        eventId: null,
        publicarEm: agendadoPara,
        palavraAssinanteMemberId: input.assinanteMemberId ?? null,
        publicado: publicarAgora,
        publicarPortalPublico: true,
        dataPublicacao: publicarAgora
          ? (current.dataPublicacao ?? now)
          : agendadoPara
            ? null
            : current.dataPublicacao,
        status: publicarAgora ? 'active' : 'draft',
        updatedAt: now,
        updatedBy: ctx.uid,
      };
      await this.deps.newsRepository.update(updated);
      return ok(updated);
    }

    const slugTaken = await this.deps.newsRepository.existsBySlug(ctx.tenantId, input.slug);
    if (slugTaken) {
      return err(
        new ConflictError(
          'Já existe uma Palavra do Venerável com esta data. Edite a existente ou publique na próxima semana.',
        ),
      );
    }

    const palavra: News = {
      id: this.deps.idGenerator.next(),
      tenantId: ctx.tenantId,
      titulo: input.titulo,
      subtitulo: input.subtitulo,
      slug: input.slug,
      imagemCapaUrl: input.imagemCapaUrl,
      conteudoHtml: input.conteudoHtml,
      autorId: ctx.uid,
      categoria: PALAVRA_DO_VENERAVEL_CATEGORIA,
      destaque: false,
      destaquePrincipal: false,
      eventId: null,
      publicarEm: agendadoPara,
      palavraAssinanteMemberId: input.assinanteMemberId ?? null,
      publicado: publicarAgora,
      publicarPortalPublico: true,
      dataPublicacao: publicarAgora ? now : null,
      contagemVisualizacoes: 0,
      createdAt: now,
      updatedAt: now,
      createdBy: ctx.uid,
      updatedBy: ctx.uid,
      deletedAt: null,
      status: publicarAgora ? 'active' : 'draft',
      ativo: true,
    };
    await this.deps.newsRepository.create(palavra);
    return ok(palavra);
  }

  private async podePublicar(ctx: AuthContext): Promise<boolean> {
    if (hasPermission(ctx, 'news:manage')) return true;

    const term = await this.deps.boardTermRepository.findActive(ctx.tenantId);
    if (!term) return false;
    const assignment =
      await this.deps.boardPositionAssignmentRepository.findByGestaoAndCargo(
        term.id,
        'veneravel_mestre',
      );
    if (!assignment) return false;
    const member = await this.deps.memberRepository.findById(assignment.memberId);
    return Boolean(
      member &&
        member.tenantId === ctx.tenantId &&
        member.situacao === 'ativo' &&
        member.userId === ctx.uid,
    );
  }
}

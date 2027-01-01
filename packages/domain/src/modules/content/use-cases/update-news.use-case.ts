import type { NewsFormValues } from '@vl6/shared';
import type { AuthContext } from '../../../shared/auth-context';
import { requirePermission } from '../../../shared/auth-context';
import type { IClock } from '../../../shared/ports';
import { NotFoundError, ConflictError, ok, err, type Result } from '../../../shared/result';
import type { News } from '../entities/news.entity';
import type { INewsRepository } from '../repositories/news.repository';

export interface UpdateNewsDeps {
  newsRepository: INewsRepository;
  clock: IClock;
}

export class UpdateNewsUseCase {
  constructor(private readonly deps: UpdateNewsDeps) {}

  async execute(ctx: AuthContext, newsId: string, input: NewsFormValues): Promise<Result<News>> {
    requirePermission(ctx, 'news:update');

    const current = await this.deps.newsRepository.findById(newsId);
    if (!current || current.tenantId !== ctx.tenantId) {
      return err(new NotFoundError('News', newsId));
    }

    if (input.slug !== current.slug) {
      const taken = await this.deps.newsRepository.existsBySlug(ctx.tenantId, input.slug);
      if (taken) {
        return err(new ConflictError(`Já existe uma notícia com o slug "${input.slug}".`));
      }
    }

    const updated: News = {
      ...current,
      ...input,
      destaque: input.destaque ?? Boolean(current.destaque),
      destaquePrincipal: input.destaquePrincipal ?? Boolean(current.destaquePrincipal),
      eventId: input.eventId === undefined ? (current.eventId ?? null) : input.eventId,
      biografiaDe:
        input.biografiaDe === undefined ? (current.biografiaDe ?? null) : input.biografiaDe,
      publicarPortalPublico:
        input.publicarPortalPublico === undefined
          ? Boolean(current.publicarPortalPublico)
          : input.publicarPortalPublico,
      conteudoPublicoHtml:
        input.conteudoPublicoHtml === undefined
          ? (current.conteudoPublicoHtml ?? null)
          : input.conteudoPublicoHtml,
      // Mapa/estado do Wix só mudam pelo sincronizador, nunca pelo formulário.
      wixPostId: current.wixPostId ?? null,
      wixPostUrl: current.wixPostUrl ?? null,
      wixSyncStatus: current.wixSyncStatus ?? null,
      wixSyncError: current.wixSyncError ?? null,
      wixContentHash: current.wixContentHash ?? null,
      wixSyncedAt: current.wixSyncedAt ?? null,
      updatedAt: this.deps.clock.now(),
      updatedBy: ctx.uid,
    };
    await this.deps.newsRepository.update(updated);

    return ok(updated);
  }
}

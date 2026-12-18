'use server';

import { invalidarSitePublico } from '@/lib/public-site/invalidar-site-publico';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import {
  announcementSchema,
  inspirationalQuoteSchema,
  newsCommentSchema,
  newsSchema,
  quoteRotationSchema,
  type AnnouncementFormValues,
  type InspirationalQuoteFormValues,
  type NewsFormValues,
} from '@vl6/shared';
import type { NotificationPriority } from '@vl6/shared';
import { requirePermission, type AnnouncementPriority, type News } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { notifyAllActiveUsers } from '@/modules/notification/lib/notify-all-active-users';
import { scrapeNewsMetadata } from '@/lib/content/scrape-news-metadata';
import { syncNewsMediaToArchive } from '@/lib/content/sync-news-media-to-archive';
import { importNewsFromUrl, type ImportNewsResult } from '@/lib/content/import-news-from-url';
import { syncWixNews } from '@/lib/content/sync-wix-news';
import {
  revertNewsFromPublicPortal,
  syncNewsToPublicPortal,
} from '@/lib/content/wix-public-sync';

/**
 * Destino Portal público (vl6.com.br): roda depois que a notícia já está
 * gravada/publicada no Portal e nunca derruba a ação editorial. Falha do
 * Wix vira estado gravado na notícia, visível na ficha.
 */
async function syncPublicPortalQuietly(
  container: ReturnType<typeof createServerContainer>,
  newsId: string,
): Promise<void> {
  try {
    await syncNewsToPublicPortal(container, newsId);
  } catch {
    // syncNewsToPublicPortal já registra o erro na notícia; aqui é só rede.
  }
}

const ANNOUNCEMENT_PRIORITY_TO_NOTIFICATION_PRIORITY: Record<
  AnnouncementPriority,
  NotificationPriority
> = {
  baixa: 'normal',
  media: 'attention',
  alta: 'urgent',
};

export interface ContentActionState {
  error: string | null;
  success?: string;
  savedId?: string;
}

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export type { ImportNewsResult };

/**
 * Importa uma not\u00edcia do site institucional (vl6.com.br) como rascunho,
 * a partir do link de uma not\u00edcia j\u00e1 publicada l\u00e1. A regra fica em
 * `importNewsFromUrl`, compartilhada com a sincroniza\u00e7\u00e3o autom\u00e1tica do
 * blog do Wix.
 */
export async function importNewsFromUrlAction(url: string): Promise<ImportNewsResult> {
  const session = await requireSession();
  const container = createServerContainer();
  const result = await importNewsFromUrl(container, session.authContext, url);
  if (result.ok) revalidatePath('/admin/conteudo/noticias');
  return result;
}

export interface SyncWixNewsActionResult {
  ok: boolean;
  newsItems: number;
  palavraItems: number;
  palavraAlreadyInPortal: number;
  palavraImported: number;
  alreadyInPortal: number;
  imported: Array<{ newsId: string; titulo: string; url: string; publicado: boolean }>;
  errors: Array<{ url: string; titulo: string; message: string }>;
  error: string | null;
}

/**
 * Executa agora, sob demanda, a mesma sincronização com o blog do site VL6
 * que roda pelo aviso da automação do Wix e pelo cron diário
 * `reconcile-news-archive`: importa e publica as
 * matérias da categoria "Notícias" que ainda não estão no Portal.
 */
export async function syncWixNewsNowAction(): Promise<SyncWixNewsActionResult> {
  const session = await requireSession();
  requirePermission(session.authContext, 'news:read');
  requirePermission(session.authContext, 'news:create');
  requirePermission(session.authContext, 'news:publish');
  const container = createServerContainer();

  try {
    const report = await syncWixNews(container, session.authContext);
    if (report.imported.length > 0) {
      revalidatePath('/admin/conteudo/noticias');
      revalidatePath('/noticias');
      revalidatePath('/palavra-do-veneravel');
      revalidatePath('/dashboard');
      invalidarSitePublico();
    }
    return { ok: true, ...report, error: null };
  } catch (error) {
    return {
      ok: false,
      newsItems: 0,
      palavraItems: 0,
      palavraAlreadyInPortal: 0,
      palavraImported: 0,
      alreadyInPortal: 0,
      imported: [],
      errors: [],
      error:
        error instanceof Error
          ? `Não foi possível ler o site VL6: ${error.message}`
          : 'Não foi possível ler o site VL6.',
    };
  }
}

const IMPORTED_FROM_URL_REGEX = /(?:Importado de|Fonte original:)\s*<a href="([^"]+)"/;

export interface BackfillNewsPublishedDateResult {
  newsId: string;
  titulo: string;
  ok: boolean;
  dataAnterior: Date | null;
  dataNova: Date | null;
  error: string | null;
}

export interface ReimportImportedNewsResult {
  newsId: string;
  titulo: string;
  url: string | null;
  ok: boolean;
  error: string | null;
}

/**
 * Reimporta, em lote, todas as notícias que possuem vínculo com uma matéria
 * original de vl6.com.br. Mantém o ID, slug, status de publicação, categoria
 * e hierarquia editorial já existentes, mas atualiza título, subtítulo, capa,
 * corpo completo, imagens e data original com o conteúdo atual da fonte.
 *
 * O link da fonte é sempre preservado de forma integral no rodapé da matéria.
 */
export async function reimportImportedNewsAction(): Promise<ReimportImportedNewsResult[]> {
  const session = await requireSession();
  const container = createServerContainer();
  const page = await container.useCases.listAllNews.execute(session.authContext, { limit: 500 });
  const results: ReimportImportedNewsResult[] = [];

  for (const news of page.items) {
    const match = news.conteudoHtml.match(IMPORTED_FROM_URL_REGEX);
    if (!match?.[1]) continue;

    const url = match[1].replace(/&amp;/g, '&');
    const scraped = await scrapeNewsMetadata(url);

    if (!scraped.ok) {
      results.push({
        newsId: news.id,
        titulo: news.titulo,
        url,
        ok: false,
        error: scraped.error,
      });
      continue;
    }

    let imagemCapaUrl: string | null = news.imagemCapaUrl;
    if (scraped.image) {
      try {
        imagemCapaUrl = new URL(scraped.image).toString();
      } catch {
        imagemCapaUrl = news.imagemCapaUrl;
      }
    }

    const sourceNote = `<p><em>Fonte original: <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(url)}</a>.</em></p>`;

    try {
      const input = newsSchema.parse({
        titulo: scraped.title,
        subtitulo: scraped.description?.trim() || null,
        slug: news.slug,
        imagemCapaUrl,
        conteudoHtml: `${scraped.contentHtml}\n${sourceNote}`,
        categoria: news.categoria,
        destaque: Boolean(news.destaque),
        destaquePrincipal: Boolean(news.destaquePrincipal),
        eventId: news.eventId ?? null,
        dataPublicacao: scraped.publishedAt ?? news.dataPublicacao,
      });

      const result = await container.useCases.updateNews.execute(
        session.authContext,
        news.id,
        input,
      );

      if (result.ok && result.value.eventId) {
        await syncNewsMediaToArchive({
          container,
          authContext: session.authContext,
          news: result.value,
          previousEventId: news.eventId ?? null,
          sourceUrl: url,
          scrapedMedia: scraped.media,
        });
      }

      results.push({
        newsId: news.id,
        titulo: result.ok ? result.value.titulo : news.titulo,
        url,
        ok: result.ok,
        error: result.ok ? null : result.error.message,
      });
    } catch (error) {
      results.push({
        newsId: news.id,
        titulo: news.titulo,
        url,
        ok: false,
        error: error instanceof Error ? error.message : 'Falha ao validar os dados importados.',
      });
    }
  }

  if (results.some((item) => item.ok)) {
    revalidatePath('/admin/conteudo/noticias');
    revalidatePath('/noticias');
    revalidatePath('/dashboard');
    invalidarSitePublico();
  }

  return results;
}

/**
 * Corrige retroativamente a `dataPublicacao` de not\u00edcias importadas do site
 * VL6 antes deste campo existir \u2014 na \u00e9poca, `CreateNewsUseCase` sempre
 * gravava `null` e `PublishNewsUseCase` carimbava "agora" ao publicar, ent\u00e3o
 * toda not\u00edcia importada mostrava a data em que entrou no Portal, n\u00e3o a
 * data real de veicula\u00e7\u00e3o no site original.
 *
 * Identifica as not\u00edcias importadas pelo link que `importNewsFromUrlAction`
 * sempre grava no rodap\u00e9 do conte\u00fado ("Importado de <a href=...>"), busca
 * cada p\u00e1gina de novo e, quando a p\u00e1gina emite `article:published_time`,
 * atualiza a data. Not\u00edcias criadas manualmente (sem esse link) n\u00e3o s\u00e3o
 * tocadas; not\u00edcias importadas cuja p\u00e1gina de origem n\u00e3o emite a tag tamb\u00e9m
 * ficam como est\u00e3o (nada para corrigir automaticamente).
 */
export async function backfillNewsPublishedDatesAction(): Promise<
  BackfillNewsPublishedDateResult[]
> {
  const session = await requireSession();
  const container = createServerContainer();

  const page = await container.useCases.listAllNews.execute(session.authContext, { limit: 500 });
  const results: BackfillNewsPublishedDateResult[] = [];

  for (const news of page.items) {
    const match = news.conteudoHtml.match(IMPORTED_FROM_URL_REGEX);
    if (!match) continue;
    const url = match[1]!.replace(/&amp;/g, '&');

    const scraped = await scrapeNewsMetadata(url);
    if (!scraped.ok || !scraped.publishedAt) continue;
    if (news.dataPublicacao && news.dataPublicacao.getTime() === scraped.publishedAt.getTime()) {
      continue;
    }

    const input = newsSchema.parse({
      titulo: news.titulo,
      subtitulo: news.subtitulo,
      slug: news.slug,
      imagemCapaUrl: news.imagemCapaUrl,
      conteudoHtml: news.conteudoHtml,
      categoria: news.categoria,
      destaque: Boolean(news.destaque),
      destaquePrincipal: Boolean(news.destaquePrincipal),
      eventId: news.eventId ?? null,
      dataPublicacao: scraped.publishedAt,
    });
    const result = await container.useCases.updateNews.execute(session.authContext, news.id, input);
    results.push({
      newsId: news.id,
      titulo: news.titulo,
      ok: result.ok,
      dataAnterior: news.dataPublicacao,
      dataNova: scraped.publishedAt,
      error: result.ok ? null : result.error.message,
    });
  }

  if (results.some((r) => r.ok)) {
    revalidatePath('/admin/conteudo/noticias');
    revalidatePath('/noticias');
    invalidarSitePublico();
  }

  return results;
}

async function validateNewsEventLink(
  container: ReturnType<typeof createServerContainer>,
  tenantId: string,
  eventId: string | null | undefined,
): Promise<string | null> {
  if (!eventId) return null;
  const event = await container.repositories.event.findById(eventId);
  if (!event || event.tenantId !== tenantId || event.deletedAt) {
    return 'O Evento selecionado não existe mais ou não pertence a esta Loja.';
  }
  return null;
}

async function saveNewNews(
  workspaceEventId: string | null,
  _prevState: ContentActionState,
  formData: FormData,
): Promise<ContentActionState> {
  const session = await requireSession();
  if (workspaceEventId) {
    requirePermission(session.authContext, 'event:read');
    requirePermission(session.authContext, 'news:create');
  }

  let input: NewsFormValues;
  try {
    input = newsSchema.parse({
      titulo: formData.get('titulo'),
      subtitulo: formData.get('subtitulo') || null,
      slug: slugify(String(formData.get('slug') || formData.get('titulo') || '')),
      imagemCapaUrl: formData.get('imagemCapaUrl') || null,
      conteudoHtml: formData.get('conteudoHtml'),
      categoria: formData.get('categoria'),
      destaque: formData.get('destaque') === 'on' || formData.get('destaquePrincipal') === 'on',
      destaquePrincipal: formData.get('destaquePrincipal') === 'on',
      eventId: workspaceEventId ?? (formData.get('eventId') || null),
      publicarPortalPublico: formData.get('publicarPortalPublico') === 'on',
      conteudoPublicoHtml: String(formData.get('conteudoPublicoHtml') || '').trim() || null,
      dataPublicacao: formData.get('dataPublicacao') || null,
    });
  } catch {
    return { error: 'Dados inválidos. Verifique os campos obrigatórios.' };
  }

  const container = createServerContainer();
  const eventLinkError = await validateNewsEventLink(
    container,
    session.authContext.tenantId,
    input.eventId,
  );
  if (eventLinkError) return { error: eventLinkError };

  if (workspaceEventId) {
    requirePermission(session.authContext, 'event:read');
    const event = await container.repositories.event.findById(workspaceEventId);
    if (!event || event.tenantId !== session.authContext.tenantId || event.deletedAt)
      return { error: 'Acontecimento não encontrado.' };
  }
  const result = await container.useCases.createNews.execute(session.authContext, input);
  if (!result.ok) return { error: result.error.message };

  if (result.value.destaquePrincipal) {
    await enforceSinglePrimaryHighlight(container, session.authContext, result.value.id);
  }

  if (result.value.eventId) {
    const sourceMatch = result.value.conteudoHtml.match(IMPORTED_FROM_URL_REGEX);
    await syncNewsMediaToArchive({
      container,
      authContext: session.authContext,
      news: result.value,
      sourceUrl: sourceMatch?.[1]?.replace(/&amp;/g, '&') ?? null,
    });
  }

  await syncPublicPortalQuietly(container, result.value.id);

  revalidatePath('/admin/conteudo/noticias');
  revalidatePath('/noticias');
  revalidatePath('/dashboard');
  revalidatePath('/acervo');
  revalidatePath('/acervo/pesquisar');
  revalidatePath('/acervo/linha-do-tempo');
  invalidarSitePublico();
  if (workspaceEventId) {
    revalidatePath(`/admin/publicacoes/${workspaceEventId}`);
    revalidatePath('/admin/publicacoes');
    invalidarSitePublico();
    return { error: null, savedId: result.value.id, success: 'Notícia salva em rascunho.' };
  }
  redirect(`/admin/conteudo/noticias/${result.value.id}`);
}

async function saveNews(
  workspaceEventId: string | null,
  newsId: string,
  _prevState: ContentActionState,
  formData: FormData,
): Promise<ContentActionState> {
  const session = await requireSession();
  if (workspaceEventId) {
    requirePermission(session.authContext, 'event:read');
    requirePermission(session.authContext, 'news:update');
  }

  let input: NewsFormValues;
  try {
    input = newsSchema.parse({
      titulo: formData.get('titulo'),
      subtitulo: formData.get('subtitulo') || null,
      slug: slugify(String(formData.get('slug') || '')),
      imagemCapaUrl: formData.get('imagemCapaUrl') || null,
      conteudoHtml: formData.get('conteudoHtml'),
      categoria: formData.get('categoria'),
      destaque: formData.get('destaque') === 'on' || formData.get('destaquePrincipal') === 'on',
      destaquePrincipal: formData.get('destaquePrincipal') === 'on',
      eventId: workspaceEventId ?? (formData.get('eventId') || null),
      publicarPortalPublico: formData.get('publicarPortalPublico') === 'on',
      conteudoPublicoHtml: String(formData.get('conteudoPublicoHtml') || '').trim() || null,
      dataPublicacao: formData.get('dataPublicacao') || null,
    });
  } catch {
    return { error: 'Dados inválidos. Verifique os campos obrigatórios.' };
  }

  const container = createServerContainer();
  const previousNews = await container.repositories.news.findById(newsId);
  if (
    workspaceEventId &&
    (!previousNews ||
      previousNews.tenantId !== session.authContext.tenantId ||
      previousNews.eventId !== workspaceEventId ||
      previousNews.deletedAt)
  )
    return { error: 'Notícia não vinculada a este acontecimento.' };
  const eventLinkError = await validateNewsEventLink(
    container,
    session.authContext.tenantId,
    input.eventId,
  );
  if (eventLinkError) return { error: eventLinkError };

  if (workspaceEventId) {
    requirePermission(session.authContext, 'event:read');
    const event = await container.repositories.event.findById(workspaceEventId);
    if (!event || event.tenantId !== session.authContext.tenantId || event.deletedAt)
      return { error: 'Acontecimento não encontrado.' };
  }
  const result = await container.useCases.updateNews.execute(session.authContext, newsId, input);
  if (!result.ok) return { error: result.error.message };

  if (result.value.destaquePrincipal) {
    await enforceSinglePrimaryHighlight(container, session.authContext, result.value.id);
  }

  const sourceMatch = result.value.conteudoHtml.match(IMPORTED_FROM_URL_REGEX);
  await syncNewsMediaToArchive({
    container,
    authContext: session.authContext,
    news: result.value,
    previousEventId: previousNews?.eventId ?? null,
    sourceUrl: sourceMatch?.[1]?.replace(/&amp;/g, '&') ?? null,
  });

  // Editar notícia já publicada atualiza o mesmo post no Wix.
  // Rascunho não sai; publicou, sincroniza.
  await syncPublicPortalQuietly(container, newsId);

  revalidatePath('/admin/conteudo/noticias');
  revalidatePath(`/admin/conteudo/noticias/${newsId}`);
  revalidatePath('/noticias');
  revalidatePath('/dashboard');
  revalidatePath('/acervo');
  revalidatePath('/acervo/pesquisar');
  revalidatePath('/acervo/linha-do-tempo');
  invalidarSitePublico();
  if (result.value.eventId) revalidatePath(`/acervo/eventos/${result.value.eventId}`);
  if (workspaceEventId) {
    revalidatePath(`/admin/publicacoes/${workspaceEventId}`);
    revalidatePath('/admin/publicacoes');
    invalidarSitePublico();
    return { error: null, savedId: result.value.id, success: 'Notícia salva.' };
  }
  return { error: null };
}

function newsToFormInput(news: News): NewsFormValues {
  return {
    titulo: news.titulo,
    subtitulo: news.subtitulo,
    slug: news.slug,
    imagemCapaUrl: news.imagemCapaUrl,
    conteudoHtml: news.conteudoHtml,
    categoria: news.categoria,
    destaque: Boolean(news.destaque),
    destaquePrincipal: Boolean(news.destaquePrincipal),
    eventId: news.eventId ?? null,
    publicarPortalPublico: Boolean(news.publicarPortalPublico),
    conteudoPublicoHtml: news.conteudoPublicoHtml ?? null,
    dataPublicacao: news.dataPublicacao,
  };
}

async function enforceSinglePrimaryHighlight(
  container: ReturnType<typeof createServerContainer>,
  authContext: Awaited<ReturnType<typeof requireSession>>['authContext'],
  primaryId: string,
): Promise<void> {
  const page = await container.useCases.listAllNews.execute(authContext, { limit: 500 });
  for (const item of page.items) {
    if (item.id === primaryId || !item.destaquePrincipal) continue;
    await container.useCases.updateNews.execute(authContext, item.id, {
      ...newsToFormInput(item),
      destaquePrincipal: false,
    });
  }
}

export async function toggleNewsFeaturedAction(newsId: string, destacar: boolean): Promise<void> {
  const session = await requireSession();
  const container = createServerContainer();
  const current = await container.repositories.news.findById(newsId);
  if (!current || current.tenantId !== session.authContext.tenantId) {
    throw new Error('Notícia não encontrada.');
  }

  const result = await container.useCases.updateNews.execute(session.authContext, newsId, {
    ...newsToFormInput(current),
    destaque: destacar,
    destaquePrincipal: destacar ? Boolean(current.destaquePrincipal) : false,
  });
  if (!result.ok) throw new Error(result.error.message);

  revalidatePath('/admin/conteudo/noticias');
  revalidatePath('/noticias');
  revalidatePath('/dashboard');
  invalidarSitePublico();
}

export async function setNewsPrimaryHighlightAction(newsId: string): Promise<void> {
  const session = await requireSession();
  const container = createServerContainer();
  const current = await container.repositories.news.findById(newsId);
  if (!current || current.tenantId !== session.authContext.tenantId) {
    throw new Error('Notícia não encontrada.');
  }

  const result = await container.useCases.updateNews.execute(session.authContext, newsId, {
    ...newsToFormInput(current),
    destaque: true,
    destaquePrincipal: true,
  });
  if (!result.ok) throw new Error(result.error.message);

  await enforceSinglePrimaryHighlight(container, session.authContext, newsId);
  revalidatePath('/admin/conteudo/noticias');
  revalidatePath('/noticias');
  revalidatePath('/dashboard');
  invalidarSitePublico();
}

export async function toggleNewsPublishedAction(newsId: string, publicar: boolean): Promise<void> {
  const session = await requireSession();
  const container = createServerContainer();
  const result = await container.useCases.publishNews.execute(
    session.authContext,
    newsId,
    publicar,
  );
  if (!result.ok) throw new Error(result.error.message);

  // Publicar Notícias/Palavra do Venerável sai sempre no vl6.com.br;
  // despublicar retira do ar. Falha do Wix não desfaz a publicação interna.
  await syncPublicPortalQuietly(container, newsId);

  revalidatePath('/admin/conteudo/noticias');
  revalidatePath('/noticias');
  revalidatePath('/dashboard');
  invalidarSitePublico();
  if (result.value.eventId) revalidatePath(`/admin/publicacoes/${result.value.eventId}`);
  revalidatePath(`/admin/conteudo/noticias/${newsId}`);
  invalidarSitePublico();
}

export async function deleteNewsAction(newsId: string): Promise<void> {
  const session = await requireSession();
  const container = createServerContainer();
  const current = await container.repositories.news.findById(newsId);
  if (current && current.tenantId === session.authContext.tenantId && current.wixPostId) {
    await revertNewsFromPublicPortal(container, current).catch(() => undefined);
  }
  const result = await container.useCases.deleteNews.execute(session.authContext, newsId);
  if (!result.ok) throw new Error(result.error.message);

  revalidatePath('/admin/conteudo/noticias');
  invalidarSitePublico();
}

export async function hardDeleteNewsAction(newsId: string): Promise<void> {
  const session = await requireSession();
  const container = createServerContainer();
  const current = await container.repositories.news.findById(newsId);
  if (current && current.tenantId === session.authContext.tenantId && current.wixPostId) {
    await revertNewsFromPublicPortal(container, current).catch(() => undefined);
  }
  const result = await container.useCases.hardDeleteNews.execute(session.authContext, newsId);
  if (!result.ok) throw new Error(result.error.message);

  revalidatePath('/admin/conteudo/noticias');
  invalidarSitePublico();
}

/**
 * "Salvar e publicar": publica logo após criar, para não obrigar a voltar à lista.
 * Só vale na tela avulsa (fora da ficha de um acontecimento). Se a publicação
 * falhar, o rascunho já está salvo e a tela abre o aviso para o Irmão corrigir.
 */
function wantsPublishOnSave(formData: FormData, workspaceEventId: string | null): boolean {
  return !workspaceEventId && formData.get('intent') === 'publicar';
}

async function publishRightAfterSave(publish: () => Promise<void>): Promise<boolean> {
  try {
    await publish();
    return true;
  } catch {
    return false;
  }
}

async function saveNewAnnouncement(
  workspaceEventId: string | null,
  _prevState: ContentActionState,
  formData: FormData,
): Promise<ContentActionState> {
  const session = await requireSession();
  if (workspaceEventId) {
    requirePermission(session.authContext, 'event:read');
    requirePermission(session.authContext, 'announcement:create');
  }

  const dataExpiracao = formData.get('dataExpiracao');
  let input: AnnouncementFormValues;
  const notificationChoice = formData.get('notificarIrmaos');
  if (notificationChoice !== 'sim' && notificationChoice !== 'nao') {
    return { error: 'Escolha Sim ou Não para notificar os Irmãos.' };
  }
  try {
    input = announcementSchema.parse({
      ...(workspaceEventId ? { eventId: workspaceEventId } : {}),
      titulo: formData.get('titulo'),
      descricao: formData.get('descricao'),
      prioridade: formData.get('prioridade'),
      destacar: formData.get('destacar') === 'on',
      dataExpiracao: dataExpiracao ? dataExpiracao : null,
      notificarIrmaos: notificationChoice === 'sim',
      requiresAcknowledgement:
        notificationChoice === 'sim' && formData.get('requiresAcknowledgement') === 'on',
    });
  } catch {
    return { error: 'Dados inválidos. Verifique os campos obrigatórios.' };
  }

  const container = createServerContainer();
  if (workspaceEventId) {
    requirePermission(session.authContext, 'event:read');
    const event = await container.repositories.event.findById(workspaceEventId);
    if (!event || event.tenantId !== session.authContext.tenantId || event.deletedAt)
      return { error: 'Acontecimento não encontrado.' };
  }
  const result = await container.useCases.createAnnouncement.execute(session.authContext, input);
  if (!result.ok) return { error: result.error.message };

  const published = wantsPublishOnSave(formData, workspaceEventId)
    ? await publishRightAfterSave(() => toggleAnnouncementPublishedAction(result.value.id, true))
    : null;

  revalidatePath('/admin/conteudo/avisos');
  invalidarSitePublico();
  if (workspaceEventId) {
    revalidatePath(`/admin/publicacoes/${workspaceEventId}`);
    revalidatePath('/admin/publicacoes');
    invalidarSitePublico();
    return { error: null, savedId: result.value.id, success: 'Aviso salvo em rascunho.' };
  }
  // Publicação pedida mas recusada: abre o rascunho salvo em vez da lista.
  redirect(
    published === false ? `/admin/conteudo/avisos/${result.value.id}` : '/admin/conteudo/avisos',
  );
}

async function saveAnnouncement(
  workspaceEventId: string | null,
  announcementId: string,
  _prevState: ContentActionState,
  formData: FormData,
): Promise<ContentActionState> {
  const session = await requireSession();
  if (workspaceEventId) {
    requirePermission(session.authContext, 'event:read');
    requirePermission(session.authContext, 'announcement:update');
  }

  const dataExpiracao = formData.get('dataExpiracao');
  let input: AnnouncementFormValues;
  const notificationChoice = formData.get('notificarIrmaos');
  if (notificationChoice !== 'sim' && notificationChoice !== 'nao') {
    return { error: 'Escolha Sim ou Não para notificar os Irmãos.' };
  }
  try {
    input = announcementSchema.parse({
      ...(workspaceEventId ? { eventId: workspaceEventId } : {}),
      titulo: formData.get('titulo'),
      descricao: formData.get('descricao'),
      prioridade: formData.get('prioridade'),
      destacar: formData.get('destacar') === 'on',
      dataExpiracao: dataExpiracao ? dataExpiracao : null,
      notificarIrmaos: notificationChoice === 'sim',
      requiresAcknowledgement:
        notificationChoice === 'sim' && formData.get('requiresAcknowledgement') === 'on',
    });
  } catch {
    return { error: 'Dados inválidos. Verifique os campos obrigatórios.' };
  }

  const container = createServerContainer();
  if (workspaceEventId) {
    const current = await container.repositories.announcement.findById(announcementId);
    if (
      !current ||
      current.tenantId !== session.authContext.tenantId ||
      current.eventId !== workspaceEventId ||
      current.deletedAt
    )
      return { error: 'Aviso não vinculado a este acontecimento.' };
  }
  if (workspaceEventId) {
    requirePermission(session.authContext, 'event:read');
    const event = await container.repositories.event.findById(workspaceEventId);
    if (!event || event.tenantId !== session.authContext.tenantId || event.deletedAt)
      return { error: 'Acontecimento não encontrado.' };
  }
  const result = await container.useCases.updateAnnouncement.execute(
    session.authContext,
    announcementId,
    input,
  );
  if (!result.ok) return { error: result.error.message };

  revalidatePath('/admin/conteudo/avisos');
  revalidatePath(`/admin/conteudo/avisos/${announcementId}`);
  revalidatePath('/dashboard');
  invalidarSitePublico();
  if (workspaceEventId) {
    revalidatePath(`/admin/publicacoes/${workspaceEventId}`);
    revalidatePath('/admin/publicacoes');
    invalidarSitePublico();
    return { error: null, savedId: result.value.id, success: 'Aviso salvo.' };
  }
  return { error: null };
}

export async function deleteAnnouncementAction(announcementId: string): Promise<void> {
  const session = await requireSession();
  const container = createServerContainer();
  const result = await container.useCases.deleteAnnouncement.execute(
    session.authContext,
    announcementId,
  );
  if (!result.ok) throw new Error(result.error.message);

  revalidatePath('/admin/conteudo/avisos');
  revalidatePath('/dashboard');
  invalidarSitePublico();
}

export async function hardDeleteAnnouncementAction(announcementId: string): Promise<void> {
  const session = await requireSession();
  const container = createServerContainer();
  const result = await container.useCases.hardDeleteAnnouncement.execute(
    session.authContext,
    announcementId,
  );
  if (!result.ok) throw new Error(result.error.message);

  revalidatePath('/admin/conteudo/avisos');
  revalidatePath('/dashboard');
  invalidarSitePublico();
}

export async function toggleAnnouncementPublishedAction(
  announcementId: string,
  publicar: boolean,
): Promise<void> {
  const session = await requireSession();
  const container = createServerContainer();
  const result = await container.useCases.publishAnnouncement.execute(
    session.authContext,
    announcementId,
    publicar,
  );
  if (!result.ok) throw new Error(result.error.message);

  if (publicar && result.value.notificarIrmaos === true) {
    // `dedupeKey` por destinatário no formato `announcement:{id}:user:{uid}`
    // — além de idempotência, é a chave que o relatório de alcance
    // (`getAnnouncementReachReportAction`) usa pra encontrar todas as
    // notificações nascidas desta publicação.
    await notifyAllActiveUsers(container, session.authContext.tenantId, {
      tipo: 'announcement',
      titulo: result.value.titulo,
      mensagem: result.value.descricao,
      link: '/avisos',
      priority: ANNOUNCEMENT_PRIORITY_TO_NOTIFICATION_PRIORITY[result.value.prioridade],
      expiresAt: result.value.dataExpiracao,
      requiresAcknowledgement: result.value.requiresAcknowledgement,
      actionLabel: result.value.requiresAcknowledgement ? 'Estou ciente' : undefined,
      dedupeKey: (userId) => `announcement:${announcementId}:user:${userId}`,
    });
  }

  revalidatePath('/admin/conteudo/avisos');
  revalidatePath('/avisos');
  revalidatePath('/', 'layout');
  revalidatePath('/dashboard');
  invalidarSitePublico();
  if (result.value.eventId) revalidatePath(`/admin/publicacoes/${result.value.eventId}`);
}

export async function createNewsCommentAction(
  newsId: string,
  slug: string,
  _prevState: ContentActionState,
  formData: FormData,
): Promise<ContentActionState> {
  const session = await requireSession();

  let input;
  try {
    input = newsCommentSchema.parse({ texto: formData.get('texto') });
  } catch {
    return { error: 'Escreva um comentário antes de enviar.' };
  }

  const container = createServerContainer();
  const result = await container.useCases.createNewsComment.execute(
    session.authContext,
    newsId,
    input.texto,
  );
  if (!result.ok) return { error: result.error.message };

  revalidatePath(`/noticias/${slug}`);
  invalidarSitePublico();
  return { error: null };
}

export async function createInspirationalQuoteAction(
  _prevState: ContentActionState,
  formData: FormData,
): Promise<ContentActionState> {
  const session = await requireSession();

  let input: InspirationalQuoteFormValues;
  try {
    input = inspirationalQuoteSchema.parse({
      texto: formData.get('texto'),
      autor: formData.get('autor'),
    });
  } catch {
    return { error: 'Dados inválidos. Verifique os campos obrigatórios.' };
  }

  const container = createServerContainer();
  const result = await container.useCases.createInspirationalQuote.execute(
    session.authContext,
    input,
  );
  if (!result.ok) return { error: result.error.message };

  revalidatePath('/admin/conteudo/frases');
  revalidatePath('/dashboard');
  invalidarSitePublico();
  redirect('/admin/conteudo/frases');
}

export async function updateInspirationalQuoteAction(
  quoteId: string,
  _prevState: ContentActionState,
  formData: FormData,
): Promise<ContentActionState> {
  const session = await requireSession();

  let input: InspirationalQuoteFormValues;
  try {
    input = inspirationalQuoteSchema.parse({
      texto: formData.get('texto'),
      autor: formData.get('autor'),
    });
  } catch {
    return { error: 'Dados inválidos. Verifique os campos obrigatórios.' };
  }

  const container = createServerContainer();
  const result = await container.useCases.updateInspirationalQuote.execute(
    session.authContext,
    quoteId,
    input,
  );
  if (!result.ok) return { error: result.error.message };

  revalidatePath('/admin/conteudo/frases');
  revalidatePath('/dashboard');
  invalidarSitePublico();
  return { error: null };
}

export async function deleteInspirationalQuoteAction(quoteId: string): Promise<void> {
  const session = await requireSession();
  const container = createServerContainer();
  const result = await container.useCases.deleteInspirationalQuote.execute(
    session.authContext,
    quoteId,
  );
  if (!result.ok) throw new Error(result.error.message);

  revalidatePath('/admin/conteudo/frases');
  invalidarSitePublico();
}

export async function hardDeleteInspirationalQuoteAction(quoteId: string): Promise<void> {
  const session = await requireSession();
  const container = createServerContainer();
  const result = await container.useCases.hardDeleteInspirationalQuote.execute(
    session.authContext,
    quoteId,
  );
  if (!result.ok) throw new Error(result.error.message);

  revalidatePath('/admin/conteudo/frases');
  invalidarSitePublico();
}

export async function toggleInspirationalQuoteActiveAction(
  quoteId: string,
  ativa: boolean,
): Promise<void> {
  const session = await requireSession();
  const container = createServerContainer();
  const result = await container.useCases.toggleInspirationalQuoteActive.execute(
    session.authContext,
    quoteId,
    ativa,
  );
  if (!result.ok) throw new Error(result.error.message);

  revalidatePath('/admin/conteudo/frases');
  revalidatePath('/dashboard');
  invalidarSitePublico();
}

export interface QuoteRotationActionState {
  error: string | null;
  success: boolean;
}

export async function updateQuoteRotationAction(
  _prevState: QuoteRotationActionState,
  formData: FormData,
): Promise<QuoteRotationActionState> {
  const session = await requireSession();

  const intervaloMinutosRaw = formData.get('intervaloMinutos');
  let input;
  try {
    input = quoteRotationSchema.parse({
      modo: formData.get('modo'),
      intervaloMinutos: intervaloMinutosRaw ? intervaloMinutosRaw : null,
    });
  } catch {
    return { error: 'Dados inválidos. Verifique os campos obrigatórios.', success: false };
  }

  const container = createServerContainer();
  const result = await container.useCases.updateTenantSettings.execute(session.authContext, {
    citacaoRotacao: {
      modo: input.modo,
      intervaloMinutos: input.modo === 'intervalo' ? input.intervaloMinutos : null,
    },
  });
  if (!result.ok) return { error: result.error.message, success: false };

  revalidatePath('/admin/conteudo/frases');
  revalidatePath('/dashboard');
  invalidarSitePublico();
  return { error: null, success: true };
}

export async function moderateNewsCommentAction(
  newsId: string,
  commentId: string,
  aprovar: boolean,
): Promise<void> {
  const session = await requireSession();
  const container = createServerContainer();
  const result = await container.useCases.moderateNewsComment.execute(
    session.authContext,
    commentId,
    aprovar,
  );
  if (!result.ok) throw new Error(result.error.message);

  revalidatePath(`/admin/conteudo/noticias/${newsId}`);
  revalidatePath('/admin/conteudo/noticias/comentarios');
  revalidatePath('/admin');
  revalidatePath(`/noticias`);
  invalidarSitePublico();
}

export async function createNewsAction(state: ContentActionState, formData: FormData) {
  return saveNewNews(null, state, formData);
}
export async function updateNewsAction(id: string, state: ContentActionState, formData: FormData) {
  return saveNews(null, id, state, formData);
}
export async function createAnnouncementAction(state: ContentActionState, formData: FormData) {
  return saveNewAnnouncement(null, state, formData);
}
export async function updateAnnouncementAction(
  id: string,
  state: ContentActionState,
  formData: FormData,
) {
  return saveAnnouncement(null, id, state, formData);
}
export async function createWorkspaceNewsAction(
  eventId: string,
  state: ContentActionState,
  formData: FormData,
) {
  return saveNewNews(eventId, state, formData);
}
export async function updateWorkspaceNewsAction(
  eventId: string,
  id: string,
  state: ContentActionState,
  formData: FormData,
) {
  return saveNews(eventId, id, state, formData);
}
export async function createWorkspaceAnnouncementAction(
  eventId: string,
  state: ContentActionState,
  formData: FormData,
) {
  return saveNewAnnouncement(eventId, state, formData);
}
export async function updateWorkspaceAnnouncementAction(
  eventId: string,
  id: string,
  state: ContentActionState,
  formData: FormData,
) {
  return saveAnnouncement(eventId, id, state, formData);
}

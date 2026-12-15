import 'server-only';

import type { AuthContext } from '@vl6/domain';
import type { createServerContainer } from '@vl6/infra';
import { newsSchema, type NewsFormValues } from '@vl6/shared';
import { scrapeNewsMetadata } from './scrape-news-metadata';

type ServerContainer = ReturnType<typeof createServerContainer>;

export interface ImportNewsResult {
  ok: boolean;
  url: string;
  titulo: string | null;
  newsId: string | null;
  error: string | null;
}

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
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

/**
 * Importa uma notícia do site institucional (vl6.com.br) como rascunho, a
 * partir do link de uma matéria já publicada lá. Busca a página no servidor
 * e extrai título, corpo completo, capa, imagens e data original (JSON-LD
 * com fallback no HTML renderizado). Sempre entra como rascunho
 * (`CreateNewsUseCase`) para revisão antes da publicação no Portal.
 *
 * Usada pela importação manual (`importNewsFromUrlAction`) e pela
 * sincronização automática com o blog do Wix (`syncWixNews`), para que as
 * duas entradas produzam exatamente o mesmo resultado.
 */
export async function importNewsFromUrl(
  container: ServerContainer,
  authContext: AuthContext,
  url: string,
  options?: { categoria?: string },
): Promise<ImportNewsResult> {
  const scraped = await scrapeNewsMetadata(url);
  if (!scraped.ok) {
    return { ok: false, url, titulo: null, newsId: null, error: scraped.error };
  }

  const baseSlug = slugify(scraped.title) || 'noticia';
  const sourceNote = `<p><em>Fonte original: <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(url)}</a>.</em></p>`;
  const conteudoHtml = `${scraped.contentHtml}\n${sourceNote}`;

  let imagemCapaUrl: string | null = null;
  if (scraped.image) {
    try {
      imagemCapaUrl = new URL(scraped.image).toString();
    } catch {
      imagemCapaUrl = null;
    }
  }

  // Até 2 tentativas: slug puro e, se já existir (outra notícia com título
  // igual ou parecido), com um sufixo curto, sem perguntar nada ao
  // Administrador nesse fluxo em lote.
  for (const slug of [baseSlug, `${baseSlug}-${Date.now().toString(36).slice(-4)}`]) {
    let input: NewsFormValues;
    try {
      input = newsSchema.parse({
        titulo: scraped.title,
        subtitulo: null,
        slug,
        imagemCapaUrl,
        conteudoHtml,
        categoria: options?.categoria ?? 'Notícias VL6',
        destaque: false,
        destaquePrincipal: false,
        eventId: null,
        dataPublicacao: scraped.publishedAt,
      });
    } catch {
      return {
        ok: false,
        url,
        titulo: scraped.title,
        newsId: null,
        error: 'Não foi possível montar a notícia a partir dessa página.',
      };
    }

    const result = await container.useCases.createNews.execute(authContext, input);
    if (result.ok) {
      return { ok: true, url, titulo: result.value.titulo, newsId: result.value.id, error: null };
    }
    if (result.error.code !== 'conflict') {
      return { ok: false, url, titulo: scraped.title, newsId: null, error: result.error.message };
    }
  }

  return {
    ok: false,
    url,
    titulo: scraped.title,
    newsId: null,
    error: 'Já existe uma notícia com esse título importada.',
  };
}

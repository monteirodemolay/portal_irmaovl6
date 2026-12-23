import 'server-only';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import { createServerContainer } from '@vl6/infra';
import { TAG_ACERVO_DO_PORTAL, TAG_DA_PARTE } from '@/lib/public-site/invalidar-site-publico';
import { fotosDaNoticia, MINIMO_FOTOS_ALBUM_NOTICIA } from './memoria-portas';

/**
 * Álbuns que vêm das Notícias (pedido de Luís, 23/12/2026: "Chegou
 * recentemente" não mostrava as notícias com álbum postadas depois de
 * novembro). Até aqui a Memória só via fotos que já tinham sido copiadas
 * para o Acervo de um Evento da agenda; matéria sem evento ligado, ou com
 * a cópia ainda pendente, ficava de fora. Agora toda Notícia publicada
 * com galeria aparece como álbum, e quem chama descarta a que já tem
 * álbum de Evento, para não repetir.
 *
 * Notícias são públicas, então a lista é a mesma para todos os Irmãos e
 * fica guardada no Data Cache (uma leitura do banco para todos). Renova
 * quando Notícias ou o Acervo mudam ou, por segurança, a cada 6 horas.
 */
export interface AlbumDeNoticia {
  newsId: string;
  slug: string;
  titulo: string;
  /** ISO da publicação. */
  data: string;
  eventId: string | null;
  capa: string | null;
  fotos: string[];
}

const LIMITE_NOTICIAS = 300;

async function lerAlbunsDeNoticias(tenantId: string): Promise<AlbumDeNoticia[]> {
  const container = createServerContainer();
  const pagina = await container.repositories.news.listPublished(tenantId, {
    limit: LIMITE_NOTICIAS,
  });
  const albuns: AlbumDeNoticia[] = [];
  for (const noticia of pagina.items) {
    if (noticia.deletedAt || !noticia.publicado) continue;
    if (noticia.categoria === 'Palavra do Venerável') continue;
    const html = noticia.conteudoPublicoHtml?.trim() || noticia.conteudoHtml;
    const fotos = fotosDaNoticia(html);
    if (fotos.length < MINIMO_FOTOS_ALBUM_NOTICIA) continue;
    const data = noticia.dataPublicacao ?? noticia.createdAt;
    albuns.push({
      newsId: noticia.id,
      slug: noticia.slug,
      titulo: noticia.titulo,
      data: new Date(data).toISOString(),
      eventId: noticia.eventId ?? null,
      capa: noticia.imagemCapaUrl ?? fotos[0] ?? null,
      fotos,
    });
  }
  return albuns;
}

const lerAlbunsDeNoticiasCompartilhado = unstable_cache(
  lerAlbunsDeNoticias,
  ['portal-albuns-de-noticias-v1'],
  {
    revalidate: 6 * 60 * 60,
    tags: [TAG_DA_PARTE.editorial, TAG_ACERVO_DO_PORTAL],
  },
);

export const loadAlbunsDeNoticias = cache((tenantId: string) =>
  lerAlbunsDeNoticiasCompartilhado(tenantId),
);

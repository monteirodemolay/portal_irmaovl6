import 'server-only';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import type { News } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { TAG_NOTICIAS_DO_PORTAL } from '@/lib/public-site/invalidar-site-publico';
import { comPalavrasEmDia } from '@/modules/content/lib/palavras-em-dia';
import { publicarAgendadosEInformarProxima } from '@/modules/publicacao/lib/publicar-agendados';

/**
 * Notícias e Palavras publicadas, lidas do banco uma vez e guardadas para
 * todos os Irmãos (pedido de Luís, 20/12/2026, para o Firestore não passar
 * da cota grátis). Antes, Notícias, Palavra do Venerável, Linha do Tempo,
 * eventos e busca do Acervo e o Início reliam até 500 notícias a cada
 * visita; agora a releitura acontece só quando uma Notícia ou Palavra é
 * publicada, editada ou retirada (`invalidarSitePublico('editorial')` ou
 * `invalidarNoticiasDoPortal()`) ou, por segurança, depois de 1 hora.
 * Palavra agendada entra no ar na hora marcada: o cache guarda quando
 * vence a próxima, e a primeira visita depois dessa hora publica e relê
 * (antes, o Início e a página da Palavra faziam essa checagem lendo todas
 * as matérias a cada visita).
 *
 * O cache guarda o texto da matéria sem as marcações de HTML (serve para
 * resumo, busca e tempo de leitura e cabe no limite do cache). Quem precisa
 * do HTML para mostrar a matéria inteira lê a matéria pelo slug.
 */
export const LIMITE_NOTICIAS_PUBLICADAS = 500;
const REVALIDAR_SEGUNDOS = 60 * 60;

/** Item da lista em cache: `conteudoHtml` vem como texto puro. */
export type NoticiaPublicada = News;

type NoticiaSerializada = Omit<
  News,
  'createdAt' | 'updatedAt' | 'deletedAt' | 'dataPublicacao' | 'publicarEm' | 'wixSyncedAt'
> & {
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  dataPublicacao: string | null;
  publicarEm?: string | null;
  wixSyncedAt?: string | null;
};

export function textoSemHtml(html: string | null | undefined): string {
  return (html ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function data(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/** Deixa a matéria leve e serializável para o Data Cache. */
export function serializarNoticia(news: News): NoticiaSerializada {
  return {
    ...news,
    conteudoHtml: textoSemHtml(news.conteudoHtml),
    conteudoPublicoHtml: null,
    createdAt: data(news.createdAt) ?? new Date(0).toISOString(),
    updatedAt: data(news.updatedAt) ?? new Date(0).toISOString(),
    deletedAt: data(news.deletedAt),
    dataPublicacao: data(news.dataPublicacao),
    publicarEm: data(news.publicarEm),
    wixSyncedAt: data(news.wixSyncedAt),
  };
}

/** Volta as datas para `Date`, como as telas esperam do repositório. */
export function reidratarNoticia(item: NoticiaSerializada): NoticiaPublicada {
  const toDate = (value: string | null | undefined) => (value ? new Date(value) : null);
  return {
    ...item,
    createdAt: new Date(item.createdAt),
    updatedAt: new Date(item.updatedAt),
    deletedAt: toDate(item.deletedAt),
    dataPublicacao: toDate(item.dataPublicacao),
    publicarEm: toDate(item.publicarEm),
    wixSyncedAt: toDate(item.wixSyncedAt),
  };
}

interface LoteDeNoticias {
  itens: NoticiaSerializada[];
  proximaAgendada: string | null;
}

/** `marca` só separa entradas do cache (ver `comPalavrasEmDia`). */
async function lerNoticiasPublicadas(tenantId: string, _marca: string): Promise<LoteDeNoticias> {
  const container = createServerContainer();
  const { proximaAgendada } = await publicarAgendadosEInformarProxima(container, tenantId);
  const page = await container.useCases.listPublishedNews.execute(tenantId, {
    limit: LIMITE_NOTICIAS_PUBLICADAS,
  });
  return { itens: page.items.map(serializarNoticia), proximaAgendada };
}

const lerNoticiasPublicadasCompartilhado = unstable_cache(
  lerNoticiasPublicadas,
  ['portal-noticias-publicadas-v2'],
  { revalidate: REVALIDAR_SEGUNDOS, tags: [TAG_NOTICIAS_DO_PORTAL] },
);

/**
 * Notícias e Palavras publicadas, mais recentes primeiro (mesma ordem do
 * repositório), até 500. `limite` recorta a lista sem nova leitura.
 */
export const listarNoticiasPublicadas = cache(
  async (tenantId: string, limite?: number): Promise<NoticiaPublicada[]> => {
    const lote = await comPalavrasEmDia((marca) =>
      lerNoticiasPublicadasCompartilhado(tenantId, marca),
    );
    const itens = lote.itens.map(reidratarNoticia);
    return typeof limite === 'number' ? itens.slice(0, limite) : itens;
  },
);

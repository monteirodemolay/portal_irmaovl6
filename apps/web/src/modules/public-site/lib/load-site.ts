import 'server-only';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import { readWixPublicConfig } from '@/lib/content/wix-public-sync';
import {
  parseSecao,
  SECAO_CHAVES,
  SITE_PADRAO,
  type SiteConteudo,
} from './site-content';
import {
  lerMateria,
  lerSecoes,
  listarMaterias,
  type EditoriaPublica,
  type Materia,
  type PaginaMaterias,
} from './wix-site-api';

/**
 * Leitura do site público, toda do Wix e com cache compartilhado da Vercel
 * (Data Cache). Nada vem do Firestore. O painel limpa o cache pela tag ao
 * salvar; a automação do Wix que avisa o Portal de matéria nova também.
 * Se o Wix não responder, as páginas usam o conteúdo de partida, sem quebrar.
 */
export const SITE_CACHE_TAG = 'site-publico';
const REVALIDATE_SECONDS = 10 * 60;

function config() {
  const read = readWixPublicConfig();
  return 'config' in read ? read.config : null;
}

async function readSiteConteudo(): Promise<SiteConteudo> {
  const cfg = config();
  if (!cfg) return SITE_PADRAO;
  const gravadas = await lerSecoes(cfg, fetch);
  const out = { ...SITE_PADRAO } as SiteConteudo;
  for (const chave of SECAO_CHAVES) {
    const item = gravadas[chave];
    if (item) (out as unknown as Record<string, unknown>)[chave] = parseSecao(chave, item.conteudo);
  }
  return out;
}

const readSiteConteudoShared = unstable_cache(readSiteConteudo, ['site-publico-secoes-v1'], {
  revalidate: REVALIDATE_SECONDS,
  tags: [SITE_CACHE_TAG],
});

export const loadSiteConteudo = cache(async (): Promise<SiteConteudo> => {
  try {
    return await readSiteConteudoShared();
  } catch {
    return SITE_PADRAO;
  }
});

const VAZIO: PaginaMaterias = { itens: [], total: 0 };

const listarShared = unstable_cache(
  async (editoria: EditoriaPublica, limit: number, offset: number) => {
    const cfg = config();
    if (!cfg) return VAZIO;
    return listarMaterias(cfg, fetch, editoria, { limit, offset });
  },
  ['site-publico-materias-v1'],
  { revalidate: REVALIDATE_SECONDS, tags: [SITE_CACHE_TAG] },
);

export const loadMaterias = cache(
  async (editoria: EditoriaPublica, limit = 12, offset = 0): Promise<PaginaMaterias> => {
    try {
      return await listarShared(editoria, limit, offset);
    } catch {
      return VAZIO;
    }
  },
);

const lerShared = unstable_cache(
  async (slug: string) => {
    const cfg = config();
    if (!cfg) return null;
    return lerMateria(cfg, fetch, slug);
  },
  ['site-publico-materia-v1'],
  { revalidate: REVALIDATE_SECONDS, tags: [SITE_CACHE_TAG] },
);

export const loadMateria = cache(async (slug: string): Promise<Materia | null> => {
  try {
    return await lerShared(slug);
  } catch {
    return null;
  }
});

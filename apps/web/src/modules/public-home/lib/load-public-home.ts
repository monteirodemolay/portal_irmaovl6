import 'server-only';
import { cache } from 'react';
import { createServerContainer } from '@vl6/infra';
import { getBoardPositionHierarchyRank, getBoardPositionLabel } from '@vl6/shared';
import { getCurrentTenant } from '@/lib/tenant/get-current-tenant';
import {
  selectPublicAgenda,
  selectPublicEditorial,
  selectPublicGallery,
  type PublicAgendaItem,
  type PublicBoardSeat,
  type PublicEditorialItem,
  type PublicGalleryItem,
} from './public-home';

export interface PublicGestao {
  id: string;
  nome: string;
  periodoInicio: string;
  periodoFim: string;
  vigente: boolean;
  veneravelNome: string | null;
  diretoria: PublicBoardSeat[];
}

export interface PublicHomeData {
  tenantNome: string;
  brasaoUrl: string | null;
  heroPhotoUrl: string | null;
  gestaoVigente: PublicGestao | null;
  noticias: PublicEditorialItem[];
  palavras: PublicEditorialItem[];
  agenda: PublicAgendaItem[];
  galeria: PublicGalleryItem[];
}

const FALLBACK_HOME: PublicHomeData = {
  tenantNome: 'Loja Maçônica Verdadeira Luz nº 6',
  brasaoUrl: '/branding/brasao.png',
  heroPhotoUrl: null,
  gestaoVigente: null,
  noticias: [],
  palavras: [],
  agenda: [],
  galeria: [],
};

// Cache curto entre requisições: a página pública é institucional e não
// precisa reler centenas de documentos do Firestore a cada visita. Isso
// também evita martelar o banco quando a cota diária estoura — nesse caso
// servimos o institucional honesto em vez da tela "Algo deu errado".
const CACHE_TTL_MS = 5 * 60 * 1000;
const FALLBACK_TTL_MS = 60 * 1000;
let homeCache: { at: number; ttl: number; data: PublicHomeData } | null = null;
let gestoesCache: { at: number; ttl: number; data: PublicGestao[] } | null = null;

async function safe<T>(promise: Promise<T>, fallback: T): Promise<T> {
  try {
    return await promise;
  } catch {
    return fallback;
  }
}

async function loadGestao(
  container: ReturnType<typeof createServerContainer>,
  term: { id: string; nome: string; periodoInicio: Date; periodoFim: Date },
  vigente: boolean,
): Promise<PublicGestao> {
  const assignments = await container.repositories.boardPositionAssignment.listByGestao(term.id);
  const seats = await Promise.all(
    assignments
      .filter((assignment) => !assignment.deletedAt)
      .map(async (assignment) => {
        const member = await safe(container.repositories.member.findById(assignment.memberId), null);
        if (!member || member.deletedAt) return null;
        // Lista branca: só nome público e cargo. Nada de contato, cadastro
        // ou qualquer outro dado pessoal interno.
        return {
          cargo: assignment.cargo,
          cargoLabel: getBoardPositionLabel(assignment.cargo),
          nome: member.nomeCompleto,
          ordem: assignment.ordem,
        };
      }),
  );
  const diretoria = seats
    .filter((seat): seat is NonNullable<typeof seat> => seat !== null)
    .sort(
      (a, b) =>
        getBoardPositionHierarchyRank(a.cargo) - getBoardPositionHierarchyRank(b.cargo) ||
        a.ordem - b.ordem,
    )
    .map(({ cargo, cargoLabel, nome }) => ({ cargo, cargoLabel, nome }));
  return {
    id: term.id,
    nome: term.nome,
    periodoInicio: term.periodoInicio.toISOString(),
    periodoFim: term.periodoFim.toISOString(),
    vigente,
    veneravelNome: diretoria.find((seat) => seat.cargo === 'veneravel_mestre')?.nome ?? null,
    diretoria,
  };
}

/** Todas as Gestões cadastradas, vigente primeiro — página pública de Gestões. */
export const loadPublicGestoes = cache(async (): Promise<PublicGestao[]> => {
  if (gestoesCache && Date.now() - gestoesCache.at < gestoesCache.ttl) return gestoesCache.data;
  try {
    const current = await getCurrentTenant();
    if (!current) return [];
    const container = createServerContainer();
    const [terms, active] = await Promise.all([
      container.repositories.boardTerm.listByTenant(current.tenant.id),
      container.repositories.boardTerm.findActive(current.tenant.id),
    ]);
    const sorted = terms
      .filter((term) => !term.deletedAt)
      .sort((a, b) => b.periodoInicio.getTime() - a.periodoInicio.getTime());
    const data = await Promise.all(
      sorted.map((term) =>
        safe(loadGestao(container, term, term.id === active?.id), {
          id: term.id,
          nome: term.nome,
          periodoInicio: term.periodoInicio.toISOString(),
          periodoFim: term.periodoFim.toISOString(),
          vigente: term.id === active?.id,
          veneravelNome: null,
          diretoria: [],
        }),
      ),
    );
    gestoesCache = { at: Date.now(), ttl: CACHE_TTL_MS, data };
    return data;
  } catch {
    gestoesCache = { at: Date.now(), ttl: FALLBACK_TTL_MS, data: gestoesCache?.data ?? [] };
    return gestoesCache.data;
  }
});

/**
 * Dados da página pública, reaproveitando o banco do Portal privado:
 * tenant/branding, Gestão vigente, Notícias e Palavra publicadas, agenda
 * marcada pública e fotos do Acervo marcadas públicas e publicadas.
 * Sem tenant resolvido pelo host (ex.: preview), devolve o institucional
 * honesto, sem inventar conteúdo.
 */
export const loadPublicHome = cache(async (): Promise<PublicHomeData> => {
  if (homeCache && Date.now() - homeCache.at < homeCache.ttl) return homeCache.data;
  try {
    const current = await getCurrentTenant();
    if (!current) return FALLBACK_HOME;
    const container = createServerContainer();
    const tenantId = current.tenant.id;
    // Limites enxutos e cada bloco isolado: se uma consulta falhar (ex.:
    // cota do Firestore), os demais blocos e a página continuam de pé.
    const [activeTerm, newsPage, eventsPage, mediaPage] = await Promise.all([
      safe(container.repositories.boardTerm.findActive(tenantId), null),
      safe(container.useCases.listPublishedNews.execute(tenantId, { limit: 80 }), { items: [], nextCursor: null, hasMore: false }),
      safe(container.repositories.event.listUpcoming(tenantId, new Date(), { limit: 30 }), { items: [], nextCursor: null, hasMore: false }),
      safe(container.repositories.archiveMedia.findByTenant(tenantId, { limit: 48 }), { items: [], nextCursor: null, hasMore: false }),
    ]);
    const { noticias, palavras } = selectPublicEditorial(newsPage.items as never[]);
    const data: PublicHomeData = {
      tenantNome: current.tenant.nome,
      brasaoUrl: current.branding.brasaoUrl ?? '/branding/brasao.png',
      heroPhotoUrl: current.tenant.heroPhotos?.dashboard?.url ?? null,
      gestaoVigente: activeTerm ? await safe(loadGestao(container, activeTerm, true), null) : null,
      noticias,
      palavras,
      agenda: selectPublicAgenda(eventsPage.items as never[]),
      galeria: selectPublicGallery(mediaPage.items as never[]),
    };
    homeCache = { at: Date.now(), ttl: CACHE_TTL_MS, data };
    return data;
  } catch {
    homeCache = { at: Date.now(), ttl: FALLBACK_TTL_MS, data: homeCache?.data ?? FALLBACK_HOME };
    return homeCache.data;
  }
});

/** Leitura pública de uma matéria pelo slug, na editoria certa. */
export async function loadPublicEditorialDetail(
  slug: string,
  categoria: 'Notícias' | 'Palavra do Venerável',
) {
  const current = await safe(getCurrentTenant(), null);
  if (!current) return null;
  const container = createServerContainer();
  const news = await safe(container.repositories.news.findPublishedBySlug(current.tenant.id, slug), null);
  if (!news) return null;
  const { toPublicEditorialItem, sanitizePublicHtml } = await import('./public-home');
  const item = toPublicEditorialItem(news);
  if (!item || item.categoria !== categoria) return null;
  return {
    data: await loadPublicHome(),
    item,
    conteudoHtml: sanitizePublicHtml(news.conteudoPublicoHtml?.trim() || news.conteudoHtml),
  };
}

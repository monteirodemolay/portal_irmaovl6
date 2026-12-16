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
        const member = await container.repositories.member.findById(assignment.memberId);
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
  return Promise.all(sorted.map((term) => loadGestao(container, term, term.id === active?.id)));
});

/**
 * Dados da página pública, reaproveitando o banco do Portal privado:
 * tenant/branding, Gestão vigente, Notícias e Palavra publicadas, agenda
 * marcada pública e fotos do Acervo marcadas públicas e publicadas.
 * Sem tenant resolvido pelo host (ex.: preview), devolve o institucional
 * honesto, sem inventar conteúdo.
 */
export const loadPublicHome = cache(async (): Promise<PublicHomeData> => {
  const current = await getCurrentTenant();
  if (!current) {
    return {
      tenantNome: 'Loja Maçônica Verdadeira Luz nº 6',
      brasaoUrl: '/branding/brasao.png',
      heroPhotoUrl: null,
      gestaoVigente: null,
      noticias: [],
      palavras: [],
      agenda: [],
      galeria: [],
    };
  }

  const container = createServerContainer();
  const tenantId = current.tenant.id;
  const [activeTerm, newsPage, eventsPage, mediaPage] = await Promise.all([
    container.repositories.boardTerm.findActive(tenantId),
    container.useCases.listPublishedNews.execute(tenantId, { limit: 500 }),
    container.repositories.event.listUpcoming(tenantId, new Date(), { limit: 100 }),
    container.repositories.archiveMedia.findByTenant(tenantId, { limit: 200 }),
  ]);

  const { noticias, palavras } = selectPublicEditorial(newsPage.items);
  return {
    tenantNome: current.tenant.nome,
    brasaoUrl: current.branding.brasaoUrl ?? '/branding/brasao.png',
    heroPhotoUrl: current.tenant.heroPhotos?.dashboard?.url ?? null,
    gestaoVigente: activeTerm ? await loadGestao(container, activeTerm, true) : null,
    noticias,
    palavras,
    agenda: selectPublicAgenda(eventsPage.items),
    galeria: selectPublicGallery(mediaPage.items),
  };
});

/** Leitura pública de uma matéria pelo slug, na editoria certa. */
export async function loadPublicEditorialDetail(
  slug: string,
  categoria: 'Notícias' | 'Palavra do Venerável',
) {
  const current = await getCurrentTenant();
  if (!current) return null;
  const container = createServerContainer();
  const news = await container.repositories.news.findPublishedBySlug(current.tenant.id, slug);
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

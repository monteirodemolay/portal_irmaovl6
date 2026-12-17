import 'server-only';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import { createServerContainer } from '@vl6/infra';
import {
  getBoardPositionHierarchyRank,
  getBoardPositionLabel,
  getBoardPositionOrdinalLabel,
} from '@vl6/shared';
import { getCurrentTenant } from '@/lib/tenant/get-current-tenant';
import { EX_VENERAVEIS_GESTOES } from './institutional-content';
import {
  editorialInGestaoPeriod,
  gestaoSlug,
  publicWixPhotoUrl,
  sanitizePublicHtml,
  selectPublicAgenda,
  selectPublicEditorial,
  selectPublicGallery,
  type PublicAgendaItem,
  type PublicBoardSeat,
  type PublicCommittee,
  type PublicEditorialItem,
  type PublicGalleryItem,
} from './public-home';

export interface PublicGestao {
  id: string;
  slug: string;
  nome: string;
  periodoInicio: string;
  periodoFim: string;
  vigente: boolean;
  veneravelNome: string | null;
  /** Capa da Gestão: foto oficial do Venerável que a representa. */
  veneravelFotoUrl: string | null;
  /** Nota da galeria aprovada (ex.: substituição no meio do mandato). */
  nota: string | null;
  diretoria: PublicBoardSeat[];
  comissoes: PublicCommittee[];
}

export interface PublicHomeData {
  tenantNome: string;
  brasaoUrl: string | null;
  heroPhotoUrl: string | null;
  gestaoVigente: PublicGestao | null;
  noticias: PublicEditorialItem[];
  palavras: PublicEditorialItem[];
  palavraAtualHtml: string | null;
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
  palavraAtualHtml: null,
  agenda: [],
  galeria: [],
};

// Cache longo entre requisições (Luís, 16/12/2026): a página pública é
// institucional e não precisa reler centenas de documentos do Firestore
// a cada visita. Com revalidação de 10 minutos, home + Gestões relendo o
// cadastro inteiro a cada ciclo consumiram ~49 mil das 50 mil leituras
// diárias gratuitas e a cota estourou. Agora cada bloco relê no máximo:
// home 1x/hora, Gestões/detalhe/eventos 1x a cada 6 horas — estimativa
// de poucos milhares de leituras/dia mesmo com tráfego contínuo, bem
// abaixo da cota. Preço: notícia/Palavra nova pode levar até 1 hora para
// aparecer no /inicio e cadastro de Gestão até 6 horas; invalidar o cache
// ao publicar exige mexer no fluxo de publicação (fora deste escopo).
//
// Duas camadas: o Data Cache do Next (`unstable_cache`), compartilhado
// entre todas as instâncias da Vercel, e a memória da instância como
// reserva. Só a memória não bastava: cada instância fria relia tudo.
// A leitura do banco vai para dentro do cache só com o tenantId (sem
// headers()/cookies(), que o Data Cache não aceita). As chaves do cache
// são mantidas de propósito: trocá-las descartaria o cache quente e
// forçaria leitura fria justamente quando a cota está estourada.
const HOME_REVALIDATE_SECONDS = 60 * 60;
const GESTOES_REVALIDATE_SECONDS = 6 * 60 * 60;
const DETAIL_REVALIDATE_SECONDS = 6 * 60 * 60;
const HOME_CACHE_TTL_MS = 60 * 60 * 1000;
const GESTOES_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
// Reserva honesta sem martelar o banco: se a leitura falhar (cota), a
// próxima tentativa só daqui a 15 minutos, não a cada 60 segundos.
const FALLBACK_TTL_MS = 15 * 60 * 1000;
let homeCache: { at: number; ttl: number; data: PublicHomeData } | null = null;
let gestoesCache: { at: number; ttl: number; data: PublicGestao[] } | null = null;

async function safe<T>(promise: Promise<T>, fallback: T): Promise<T> {
  try {
    return await promise;
  } catch {
    return fallback;
  }
}

type MemberCache = Map<string, Promise<{ nomeCompleto: string; fotoUrl: string | null; deletedAt: Date | null } | null>>;

/** Um membro aparece em várias Gestões: uma leitura só por membro na
 * varredura inteira, para não multiplicar leituras do banco (cota). */
function findMemberCached(
  container: ReturnType<typeof createServerContainer>,
  cache: MemberCache,
  memberId: string,
) {
  let pending = cache.get(memberId);
  if (!pending) {
    pending = safe(container.repositories.member.findById(memberId), null);
    cache.set(memberId, pending);
  }
  return pending;
}

async function loadGestao(
  container: ReturnType<typeof createServerContainer>,
  term: { id: string; nome: string; periodoInicio: Date; periodoFim: Date },
  vigente: boolean,
  memberCache: MemberCache = new Map(),
): Promise<PublicGestao> {
  const [assignments, committees] = await Promise.all([
    container.repositories.boardPositionAssignment.listByGestao(term.id),
    // Comissões cadastradas da Gestão; falha aqui não derruba a página.
    safe(container.repositories.committee.listByGestao(term.id), []),
  ]);
  const seats = await Promise.all(
    assignments
      .filter((assignment) => !assignment.deletedAt)
      .map(async (assignment) => {
        const member = await findMemberCached(container, memberCache, assignment.memberId);
        if (!member || member.deletedAt) return null;
        // Lista branca: nome público, cargo e, só na Gestão vigente ou
        // para o Venerável de cada Gestão, a foto oficial já pública no
        // CDN do Wix (doc 27). Nada de contato, cadastro ou outro dado
        // pessoal interno, e nenhuma leitura nova: o membro já veio.
        return {
          cargo: assignment.cargo,
          cargoLabel: getBoardPositionLabel(assignment.cargo),
          nome: member.nomeCompleto,
          fotoUrl:
            vigente || assignment.cargo === 'veneravel_mestre'
              ? publicWixPhotoUrl(member.fotoUrl)
              : null,
          ordem: assignment.ordem,
        };
      }),
  );
  const ordenados = seats
    .filter((seat): seat is NonNullable<typeof seat> => seat !== null)
    .sort(
      (a, b) =>
        getBoardPositionHierarchyRank(a.cargo) - getBoardPositionHierarchyRank(b.cargo) ||
        a.ordem - b.ordem,
    )
    // Mesmo cargo e mesmo nome duas vezes no cadastro aparece uma vez só.
    .filter(
      (seat, index, all) =>
        all.findIndex((other) => other.cargo === seat.cargo && other.nome === seat.nome) === index,
    );
  // Diácono/Experto admitem múltiplos: 1º, 2º... na ordem do cadastro.
  const posicaoPorCargo = new Map<string, number>();
  const diretoria = ordenados.map(({ cargo, nome, fotoUrl }) => {
    const posicao = (posicaoPorCargo.get(cargo) ?? 0) + 1;
    posicaoPorCargo.set(cargo, posicao);
    return { cargo, cargoLabel: getBoardPositionOrdinalLabel(cargo, posicao), nome, fotoUrl };
  });
  // Só comissão cadastrada e com membro resolvido aparece; nome e
  // descrição do cadastro e nome dos membros, nada além disso.
  const comissoes = (
    await Promise.all(
      committees
        .filter((committee) => !committee.deletedAt && committee.nome.trim())
        .map(async (committee) => {
          const membros = (
            await Promise.all(
              [...new Set(committee.membrosIds)].map(async (memberId) => {
                const member = await findMemberCached(container, memberCache, memberId);
                return member && !member.deletedAt ? member.nomeCompleto : null;
              }),
            )
          ).filter((nome): nome is string => Boolean(nome));
          if (membros.length === 0) return null;
          return {
            id: committee.id,
            nome: committee.nome.trim().slice(0, 200),
            descricao: committee.descricao?.trim()
              ? committee.descricao.trim().slice(0, 500)
              : null,
            membros,
          };
        }),
    )
  )
    .filter((committee): committee is PublicCommittee => committee !== null)
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  return {
    id: term.id,
    slug: gestaoSlug(term.nome, term.periodoInicio.toISOString()),
    nome: term.nome,
    periodoInicio: term.periodoInicio.toISOString(),
    periodoFim: term.periodoFim.toISOString(),
    vigente,
    veneravelNome: diretoria.find((seat) => seat.cargo === 'veneravel_mestre')?.nome ?? null,
    veneravelFotoUrl:
      diretoria.find((seat) => seat.cargo === 'veneravel_mestre')?.fotoUrl ?? null,
    nota: null,
    diretoria,
    comissoes,
  };
}

/**
 * Unificação Gestões Anteriores + Galeria de Ex-Veneráveis (Luís,
 * 16/12/2026): a lista aprovada da galeria completa o cadastro quando
 * uma leitura falha (cota) ou o cargo ainda não foi lançado. Nome do
 * Venerável e nota vêm da galeria; 1º/2º Vigilantes e demais cargos
 * só aparecem quando cadastrados — sem cadastro, sem cargo inventado.
 */
function enrichGestoesWithExVeneraveis(gestoes: PublicGestao[]): PublicGestao[] {
  const usados = new Set<string>();
  return gestoes.map((gestao) => {
    const daGaleria = EX_VENERAVEIS_GESTOES.filter((item) => item.gestao === gestao.nome);
    if (daGaleria.length === 0) return gestao;
    const porNome = gestao.veneravelNome
      ? daGaleria.find((item) => item.nome === gestao.veneravelNome)
      : undefined;
    const escolhido =
      porNome ?? daGaleria.find((item) => !usados.has(`${item.gestao}-${item.nome}`));
    if (!escolhido) return gestao;
    usados.add(`${escolhido.gestao}-${escolhido.nome}`);
    if (gestao.veneravelNome) return { ...gestao, nota: escolhido.nota ?? gestao.nota };
    return {
      ...gestao,
      veneravelNome: escolhido.nome,
      nota: escolhido.nota ?? null,
      diretoria: [
        {
          cargo: 'veneravel_mestre',
          cargoLabel: getBoardPositionLabel('veneravel_mestre'),
          nome: escolhido.nome,
          fotoUrl: gestao.veneravelFotoUrl,
        },
        ...gestao.diretoria,
      ],
    };
  });
}

/**
 * Reserva honesta quando o cadastro não responde (cota do banco): a
 * galeria aprovada sustenta a página de Gestões em vez de tela vazia.
 * Período segue o padrão do Cadastro de Gestões (31/05 a 30/05) só
 * para recortar Palavra/Notícias; cargos além do Venerável não são
 * inventados e voltam do cadastro assim que ele responder.
 */
function fallbackGestoesFromExVeneraveis(): PublicGestao[] {
  const gestoes = EX_VENERAVEIS_GESTOES.map((item) => {
    const [inicio, fim] = item.gestao.split('/').map(Number);
    return {
      id: `galeria-${item.gestao}-${item.nome}`,
      slug: gestaoSlug(item.gestao),
      nome: item.gestao,
      periodoInicio: new Date(Date.UTC((inicio ?? 2009), 4, 31, 12)).toISOString(),
      periodoFim: new Date(Date.UTC((fim ?? 2010), 4, 30, 12)).toISOString(),
      vigente: false,
      veneravelNome: item.nome,
      veneravelFotoUrl: null,
      nota: item.nota ?? null,
      diretoria: [
        {
          cargo: 'veneravel_mestre',
          cargoLabel: getBoardPositionLabel('veneravel_mestre'),
          nome: item.nome,
          fotoUrl: null,
        },
      ],
      comissoes: [],
    } satisfies PublicGestao;
  });
  // Gestão vigente conhecida e conferida em produção (16/12/2026),
  // para a reserva não esconder quem conduz a Oficina hoje, com selinho Vigente.
  const vigente: PublicGestao = {
    id: 'galeria-2026/2027-Dino Moraes de Sousa',
    slug: '2026-2027',
    nome: '2026/2027',
    periodoInicio: new Date(Date.UTC(2026, 5, 12, 12)).toISOString(),
    periodoFim: new Date(Date.UTC(2027, 5, 11, 12)).toISOString(),
    vigente: true,
    veneravelNome: 'Dino Moraes de Sousa',
    veneravelFotoUrl: null,
    nota: null,
    diretoria: [
      { cargo: 'veneravel_mestre', cargoLabel: getBoardPositionLabel('veneravel_mestre'), nome: 'Dino Moraes de Sousa', fotoUrl: null },
      { cargo: 'primeiro_vigilante', cargoLabel: getBoardPositionLabel('primeiro_vigilante'), nome: 'Evando Carmo Peres', fotoUrl: null },
      { cargo: 'segundo_vigilante', cargoLabel: getBoardPositionLabel('segundo_vigilante'), nome: 'Gilson Borges Mendonça', fotoUrl: null },
    ],
    comissoes: [],
  };
  return dedupeGestaoSlugs([vigente, ...gestoes]);
}

/** Duas Gestões no mesmo ano ganham endereço próprio cada uma. */
function dedupeGestaoSlugs(gestoes: PublicGestao[]): PublicGestao[] {
  const contagem = new Map<string, number>();
  for (const gestao of gestoes) contagem.set(gestao.slug, (contagem.get(gestao.slug) ?? 0) + 1);
  const usados = new Set<string>();
  return gestoes.map((gestao) => {
    if ((contagem.get(gestao.slug) ?? 0) < 2 && !usados.has(gestao.slug)) {
      usados.add(gestao.slug);
      return gestao;
    }
    const nome = (gestao.veneravelNome ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean);
    const sufixo = nome.length > 1 ? `${nome[0]}-${nome[nome.length - 1]}` : nome[0] ?? 'outra';
    let slug = `${gestao.slug}-${sufixo}`;
    let contador = 2;
    while (usados.has(slug)) slug = `${gestao.slug}-${sufixo}-${contador++}`;
    usados.add(slug);
    return { ...gestao, slug };
  });
}

async function readPublicGestoes(tenantId: string): Promise<PublicGestao[]> {
  const container = createServerContainer();
  const [terms, active] = await Promise.all([
    container.repositories.boardTerm.listByTenant(tenantId),
    container.repositories.boardTerm.findActive(tenantId),
  ]);
  const sorted = terms
    .filter((term) => !term.deletedAt)
    .sort((a, b) => b.periodoInicio.getTime() - a.periodoInicio.getTime());
  const memberCache: MemberCache = new Map();
  const gestoes = await Promise.all(
    sorted.map((term) =>
      safe(loadGestao(container, term, term.id === active?.id, memberCache), {
        id: term.id,
        slug: gestaoSlug(term.nome, term.periodoInicio.toISOString()),
        nome: term.nome,
        periodoInicio: term.periodoInicio.toISOString(),
        periodoFim: term.periodoFim.toISOString(),
        vigente: term.id === active?.id,
        veneravelNome: null,
        veneravelFotoUrl: null,
        nota: null,
        diretoria: [],
        comissoes: [],
      }),
    ),
  );
  return dedupeGestaoSlugs(enrichGestoesWithExVeneraveis(gestoes));
}

const readPublicGestoesShared = unstable_cache(readPublicGestoes, ['public-home-gestoes-v5'], {
  revalidate: GESTOES_REVALIDATE_SECONDS,
  tags: ['public-home'],
});

/** Todas as Gestões cadastradas, vigente primeiro — página pública de Gestões. */
export const loadPublicGestoes = cache(async (): Promise<PublicGestao[]> => {
  if (gestoesCache && Date.now() - gestoesCache.at < gestoesCache.ttl) return gestoesCache.data;
  try {
    const current = await getCurrentTenant();
    if (!current) return fallbackGestoesFromExVeneraveis();
    const data = await readPublicGestoesShared(current.tenant.id);
    // Cadastro vazio aqui é banco indisponível, não Loja sem Gestões:
    // a galeria aprovada sustenta a página e a próxima visita relê.
    if (data.length === 0) {
      const reserva = fallbackGestoesFromExVeneraveis();
      gestoesCache = { at: Date.now(), ttl: FALLBACK_TTL_MS, data: reserva };
      return reserva;
    }
    gestoesCache = { at: Date.now(), ttl: GESTOES_CACHE_TTL_MS, data };
    return data;
  } catch {
    gestoesCache = {
      at: Date.now(),
      ttl: FALLBACK_TTL_MS,
      data: gestoesCache?.data ?? fallbackGestoesFromExVeneraveis(),
    };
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
    const blocks = await readPublicHomeBlocksShared(current.tenant.id);
    const data: PublicHomeData = {
      tenantNome: current.tenant.nome,
      brasaoUrl: current.branding.brasaoUrl ?? '/branding/brasao.png',
      heroPhotoUrl: current.tenant.heroPhotos?.dashboard?.url ?? null,
      ...blocks,
    };
    homeCache = { at: Date.now(), ttl: HOME_CACHE_TTL_MS, data };
    return data;
  } catch {
    homeCache = { at: Date.now(), ttl: FALLBACK_TTL_MS, data: homeCache?.data ?? FALLBACK_HOME };
    return homeCache.data;
  }
});

type PublicHomeBlocks = Pick<
  PublicHomeData,
  'gestaoVigente' | 'noticias' | 'palavras' | 'palavraAtualHtml' | 'agenda' | 'galeria'
>;

async function readPublicHomeBlocks(tenantId: string): Promise<PublicHomeBlocks> {
  const container = createServerContainer();
  // Limites enxutos e cada bloco isolado: se uma consulta falhar (ex.:
  // cota do Firestore), os demais blocos e a página continuam de pé.
  const [activeTerm, newsPage, eventsPage, mediaPage] = await Promise.all([
    safe(container.repositories.boardTerm.findActive(tenantId), null),
    safe(container.useCases.listPublishedNews.execute(tenantId, { limit: 80 }), { items: [], nextCursor: null, hasMore: false }),
    safe(container.repositories.event.listUpcoming(tenantId, new Date(), { limit: 30 }), { items: [], nextCursor: null, hasMore: false }),
    safe(container.repositories.archiveMedia.findByTenant(tenantId, { limit: 48 }), { items: [], nextCursor: null, hasMore: false }),
  ]);
  const { noticias, palavras } = selectPublicEditorial(newsPage.items as never[]);
  // Texto inteiro só da Palavra mais recente, para leitura completa no
  // pop-up da página inicial sem sair dela (pedido de Luís, 16/12/2026).
  // Sanitizado igual à página de leitura; as demais Palavras continuam
  // só com resumo na lista, sem pesar o cache.
  const palavraAtual = palavras[0]
    ? (newsPage.items as { slug: string; conteudoHtml: string; conteudoPublicoHtml?: string | null }[]).find(
        (item) => item.slug.trim() === palavras[0]!.slug,
      )
    : undefined;
  const blocks: PublicHomeBlocks = {
    gestaoVigente: activeTerm ? await safe(loadGestao(container, activeTerm, true), null) : null,
    noticias,
    palavras,
    palavraAtualHtml: palavraAtual
      ? sanitizePublicHtml(palavraAtual.conteudoPublicoHtml?.trim() || palavraAtual.conteudoHtml)
      : null,
    agenda: selectPublicAgenda(eventsPage.items as never[]),
    galeria: selectPublicGallery(mediaPage.items as never[]),
  };
  // Tudo vazio quase sempre é banco indisponível (cota): lançar impede o
  // Data Cache de guardar a página vazia pelo período de revalidação.
  if (!blocks.gestaoVigente && !noticias.length && !palavras.length) {
    throw new Error('Página pública sem dados do banco — não guardar no cache.');
  }
  return blocks;
}

const readPublicHomeBlocksShared = unstable_cache(readPublicHomeBlocks, ['public-home-blocks-v5'], {
  revalidate: HOME_REVALIDATE_SECONDS,
  tags: ['public-home'],
});

/** Leitura pública de uma matéria pelo slug, na editoria certa. */
export async function loadPublicEditorialDetail(
  slug: string,
  categoria: 'Notícias' | 'Palavra do Venerável',
) {
  const current = await safe(getCurrentTenant(), null);
  if (!current) return null;
  const detail = await safe(readPublicEditorialDetailShared(current.tenant.id, slug), null);
  if (!detail || detail.item.categoria !== categoria) return null;
  const data = await loadPublicHome();
  // Assinatura salva no cadastro da Gestão (Luís, 16/12/2026): quem é o
  // Venerável e o nome da Gestão da época da Palavra, sem logo embaixo.
  // Sem Gestão da época resolvida, vale a vigente; sem cadastro, a
  // página usa a assinatura guardada no texto como reserva.
  let assinatura: { veneravelNome: string; gestaoNome: string | null } | null = null;
  if (categoria === 'Palavra do Venerável') {
    const gestoes = await safe(loadPublicGestoes(), [] as PublicGestao[]);
    const publicadaEm = detail.item.dataPublicacao ? new Date(detail.item.dataPublicacao).getTime() : null;
    const daEpoca =
      publicadaEm === null
        ? null
        : (gestoes.find(
            (gestao) =>
              new Date(gestao.periodoInicio).getTime() <= publicadaEm &&
              publicadaEm <= new Date(gestao.periodoFim).getTime(),
          ) ?? null);
    const gestao = daEpoca ?? data.gestaoVigente;
    if (gestao?.veneravelNome) {
      assinatura = { veneravelNome: gestao.veneravelNome, gestaoNome: gestao.nome };
    }
  }
  return { data, item: detail.item, conteudoHtml: detail.conteudoHtml, assinatura };
}

async function readPublicEditorialDetail(tenantId: string, slug: string) {
  const container = createServerContainer();
  const news = await container.repositories.news.findPublishedBySlug(tenantId, slug);
  if (!news) return null;
  const { toPublicEditorialItem, sanitizePublicHtml } = await import('./public-home');
  const item = toPublicEditorialItem(news);
  if (!item) return null;
  return {
    item,
    conteudoHtml: sanitizePublicHtml(news.conteudoPublicoHtml?.trim() || news.conteudoHtml),
  };
}

const readPublicEditorialDetailShared = unstable_cache(
  readPublicEditorialDetail,
  ['public-home-detail-v3'],
  { revalidate: DETAIL_REVALIDATE_SECONDS, tags: ['public-home'] },
);


export interface PublicGestaoDetail {
  gestao: PublicGestao;
  noticias: PublicEditorialItem[];
  palavras: PublicEditorialItem[];
  eventos: PublicAgendaItem[];
}

async function readPublicGestaoEvents(
  tenantId: string,
  periodoInicioIso: string,
  periodoFimIso: string,
): Promise<PublicAgendaItem[]> {
  const container = createServerContainer();
  const events = await container.repositories.event.listInRange(
    tenantId,
    new Date(periodoInicioIso),
    new Date(periodoFimIso),
  );
  // Mesma lista branca da agenda: só evento público, Sessão fechada
  // nunca sai. Aqui o período já passou, então sem corte de "futuro".
  return events
    .filter(
      (event) => !event.deletedAt && event.nivelAcesso === 'publico' && event.tipo !== 'sessao',
    )
    .sort((a, b) => b.dataInicio.getTime() - a.dataInicio.getTime())
    .slice(0, 24)
    .map((event) => ({
      titulo: event.titulo.trim().slice(0, 200),
      dataInicio: event.dataInicio.toISOString(),
      local: event.local.trim().slice(0, 200),
      descricaoCurta: null,
      capaUrl: null,
    }));
}

const readPublicGestaoEventsShared = unstable_cache(
  readPublicGestaoEvents,
  ['public-home-gestao-eventos-v1'],
  { revalidate: DETAIL_REVALIDATE_SECONDS, tags: ['public-home'] },
);

/**
 * Página própria de cada Gestão pelo ano: cargos e comissões do
 * cadastro dela e Notícias, Palavra e eventos públicos do período
 * (início e fim do Cadastro de Gestões), sem inventar o que não tiver.
 */
export async function loadPublicGestaoDetail(slug: string): Promise<PublicGestaoDetail | null> {
  const gestoes = await safe(loadPublicGestoes(), [] as PublicGestao[]);
  const gestao = gestoes.find((item) => item.slug === slug) ?? null;
  if (!gestao) return null;
  const [home, tenant] = await Promise.all([
    safe(loadPublicHome(), FALLBACK_HOME),
    safe(getCurrentTenant(), null),
  ]);
  const eventos = tenant
    ? await safe(
        readPublicGestaoEventsShared(tenant.tenant.id, gestao.periodoInicio, gestao.periodoFim),
        [] as PublicAgendaItem[],
      )
    : [];
  return {
    gestao,
    noticias: editorialInGestaoPeriod(home.noticias, gestao.periodoInicio, gestao.periodoFim),
    palavras: editorialInGestaoPeriod(home.palavras, gestao.periodoInicio, gestao.periodoFim),
    eventos,
  };
}

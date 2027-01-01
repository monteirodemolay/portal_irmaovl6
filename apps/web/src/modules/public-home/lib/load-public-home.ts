import 'server-only';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import { createServerContainer } from '@vl6/infra';
import {
  getBoardPositionHierarchyRank,
  getBoardPositionLabel,
  getBoardPositionOrdinalLabel,
} from '@vl6/shared';
import {
  contatosDoIrmao,
  resolveEffectivePublication,
  type Member,
  dentroDoPeriodo,
  HISTORICAL_BOARD_TERMS_VL6,
  acontecimentoNaAgenda,
  acontecimentoPublicado,
} from '@vl6/domain';
import { getCurrentTenant } from '@/lib/tenant/get-current-tenant';
import { PUBLIC_HOME_CACHE_TAG, TAG_DA_PARTE } from '@/lib/public-site/invalidar-site-publico';
import { comPalavrasEmDia } from '@/modules/content/lib/palavras-em-dia';
import { publicarAgendadosEInformarProxima } from '@/modules/publicacao/lib/publicar-agendados';
import { EX_VENERAVEIS_GESTOES } from './institutional-content';
import {
  editorialInGestaoPeriod,
  gestaoSlug,
  publicProfilePhotoUrl,
  sanitizePublicHtml,
  selectPublicAgenda,
  selectPublicEditorial,
  toPublicEditorialItem,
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
  /** Foto oficial do Venerável, para cartões e galeria. */
  veneravelFotoUrl: string | null;
  /** Logo da Gestão, quando existir. Sem logo, a capa fica vazia. */
  logoUrl: string | null;
  /** Instagram do perfil do Venerável, quando cadastrado. */
  veneravelInstagram: string | null;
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
// aparecer no /inicio e cadastro de Gestão até 6 horas.
//
// Desde 18/12/2026 (auditoria, M4) publicar, editar ou retirar Notícia,
// Palavra, Gestão, agenda ou Acervo chama `invalidarSitePublico(parte)`,
// que desde 20/12/2026 vence na hora só a etiqueta da parte afetada
// (editorial, agenda, acervo ou gestoes); 'public-home' vence tudo. Para isso valer em todas as
// instâncias, a memória da instância guarda o resultado só por 5 minutos;
// reler o Data Cache não gasta leitura do Firestore.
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
const HOME_CACHE_TTL_MS = 5 * 60 * 1000;
const GESTOES_CACHE_TTL_MS = 5 * 60 * 1000;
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

type MemberCache = Map<string, Promise<Member | null>>;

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

function publicInstagramHandle(value: string | null | undefined): string | null {
  if (!value) return null;
  const texto = value.trim();
  const daUrl = texto.match(/instagram\.com\/([A-Za-z0-9._]+)/i)?.[1];
  const handle = (daUrl ?? texto.replace(/^@/, '')).replace(/\/$/, '');
  return /^[A-Za-z0-9._]{1,30}$/.test(handle) ? handle : null;
}

/**
 * Instagram do Venerável, lido do registro único (documento 41). Só para quem
 * já o tinha no Site (registro antigo preenchido): preencher a rede no perfil,
 * que é do Portal, não publica o dado de quem nunca esteve aqui. Se o Irmão
 * escolher não mostrar a rede, ela também sai do Site.
 */
async function instagramDoVeneravel(
  container: ReturnType<typeof createServerContainer>,
  irmao: Member,
): Promise<string | null> {
  if (!publicInstagramHandle(irmao.redesSociais?.instagram)) return null;
  const { memberCentralProfile, publicationSettings } = container.repositories;
  return safe(
    Promise.all([
      memberCentralProfile.findByMemberId(irmao.tenantId, irmao.id),
      publicationSettings.findByMemberId(irmao.tenantId, irmao.id),
    ]).then(([perfil, escolhas]) =>
      resolveEffectivePublication(escolhas).externalLinks.instagram
        ? publicInstagramHandle(contatosDoIrmao(irmao, perfil).instagram)
        : null,
    ),
    null,
  );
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
        // Lista branca: nome, cargo e a foto do perfil com o
        // enquadramento salvo. Nada de contato, cadastro ou outro dado
        // pessoal interno, e nenhuma leitura nova: o membro já veio.
        return {
          cargo: assignment.cargo,
          cargoLabel: getBoardPositionLabel(assignment.cargo),
          nome: member.nomeCompleto,
          fotoUrl: publicProfilePhotoUrl(member.fotoUrl),
          fotoAjuste: member.fotoAjuste ?? null,
          instagram:
            assignment.cargo === 'veneravel_mestre'
              ? await instagramDoVeneravel(container, member)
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
  const diretoria = ordenados.map(({ cargo, nome, fotoUrl, fotoAjuste, instagram }) => {
    const posicao = (posicaoPorCargo.get(cargo) ?? 0) + 1;
    posicaoPorCargo.set(cargo, posicao);
    return {
      cargo,
      cargoLabel: getBoardPositionOrdinalLabel(cargo, posicao),
      nome,
      fotoUrl,
      fotoAjuste,
      instagram,
    };
  });
  // Só comissão cadastrada e com membro resolvido aparece; nome e
  // descrição do cadastro, nome e foto dos membros, nada além disso.
  const comissoes = (
    await Promise.all(
      committees
        .filter((committee) => !committee.deletedAt && committee.nome.trim())
        .map(async (committee): Promise<PublicCommittee | null> => {
          const membros = (
            await Promise.all(
              [...new Set(committee.membrosIds)].map(async (memberId) => {
                const member = await findMemberCached(container, memberCache, memberId);
                return member && !member.deletedAt
                  ? {
                      nome: member.nomeCompleto,
                      fotoUrl: publicProfilePhotoUrl(member.fotoUrl),
                      fotoAjuste: member.fotoAjuste ?? null,
                    }
                  : null;
              }),
            )
          )
            .filter((membro): membro is NonNullable<typeof membro> => membro !== null)
            // Ordem alfabética: ninguém vem antes por preferência.
            .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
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
    veneravelFotoUrl: diretoria.find((seat) => seat.cargo === 'veneravel_mestre')?.fotoUrl ?? null,
    logoUrl: vigente
      ? 'https://static.wixstatic.com/media/fda302_6d1ff9698e0440dbb7c06407e899c271~mv2.webp'
      : null,
    veneravelInstagram:
      diretoria.find((seat) => seat.cargo === 'veneravel_mestre')?.instagram ?? null,
    nota: null,
    diretoria,
    comissoes,
  };
}

/**
 * Fotos oficiais já públicas na galeria de Ex-Veneráveis do site atual
 * (vl6.com.br/exveneraveis, conferido em 16/12/2026). Só preenchem a
 * capa quando o cadastro do Portal não traz foto pública do Venerável.
 */
const EX_VENERAVEL_PHOTO_BY_GESTAO_NOME: Record<string, string> = {
  '2025/2026-Helton José Chacarosque da Silva':
    'https://static.wixstatic.com/media/fda302_bb02f8e1374248999bfdc4960ec33727~mv2.png',
  '2024/2025-Timóteo David Marcelino de Oliveira':
    'https://static.wixstatic.com/media/fda302_a2e4e5241047437e850ab0db28af08a7~mv2.png',
  '2023/2024-Célio Fernando de Paula':
    'https://static.wixstatic.com/media/fda302_471cd8894da5415a925a9d9f1441f798~mv2.png',
  '2022/2023-Fernando Veríssimo':
    'https://static.wixstatic.com/media/fda302_cfac21b584e14cd886ced8a1c83f9992~mv2.png',
  '2021/2022-Ricardo Abou Rjeili':
    'https://static.wixstatic.com/media/fda302_9210f1eb361e4f8fa65602dc9cbaec37~mv2.png',
  '2020/2021-Dino Moraes de Sousa':
    'https://static.wixstatic.com/media/fda302_885761ba167543dbb69ce7d23a4b9858~mv2.png',
  '2019/2020-João Mário Vieira de Paula e Silva':
    'https://static.wixstatic.com/media/fda302_ef05c8218a9f420f80d28015baf0786c~mv2.png',
  '2018/2019-Irumuara Interaminense Uliana':
    'https://static.wixstatic.com/media/fda302_4204af8649304d2091a9d0892d4e606e~mv2.png',
  '2017/2018-Bruno Langoni Salgado':
    'https://static.wixstatic.com/media/fda302_b5b35576052045c2a156f01925db0abd~mv2.png',
  '2016/2017-Arício Vieira da Silva':
    'https://static.wixstatic.com/media/fda302_66a395f88d604dea956743e6f3f1b33b~mv2.png',
  '2015/2016-Fernando Rodrigues de Sousa':
    'https://static.wixstatic.com/media/fda302_d319fe80a15d4ff79202e1bac82bf7d2~mv2.png',
  '2014/2015-Sebastião Lázaro Pereira':
    'https://static.wixstatic.com/media/fda302_942666c813474f7ab5528286495436ed~mv2.png',
  '2013/2014-Edivaldo Conceição de Melo':
    'https://static.wixstatic.com/media/fda302_e3e724c3b7624bf19c10ce04df556b73~mv2.png',
  '2012/2013-Ricardo Hahimoto de Menezes':
    'https://static.wixstatic.com/media/fda302_c7190edb7ec24bdf8a4bd2fc7815417c~mv2.png',
  '2012/2013-Eduardo Rodrigues Lima':
    'https://static.wixstatic.com/media/fda302_723c1f7eb4664de28befbe763d3c157b~mv2.png',
  '2011/2012-Vinícius Bozzolan de Lima':
    'https://static.wixstatic.com/media/fda302_95b9799c053d4a9996bb66d88642c6eb~mv2.png',
  '2010/2011-Cícero Otaviano Teixeira':
    'https://static.wixstatic.com/media/fda302_9e1f2e8e7d0b44ce828cc85bdd296db8~mv2.png',
  '2009/2010-Parisi Mário Vittorio':
    'https://static.wixstatic.com/media/fda302_6714f1c315334c118bf3dd3fe229a6ff~mv2.png',
  // Pasta Institucional / Ex-Veneráveis do Media Wix, buscadas pelo nome
  // a pedido de Luís em 16/12/2026: “Na Mídia tem as fotos. Busque pelos nomes”.
  '2007/2008-Adalberto José da Silva':
    'https://static.wixstatic.com/media/fda302_b6e44f49b16847caa6505e285e49ae5d~mv2.png',
  '1986/1987-Manoel de Souza Vitorelli Bassi':
    'https://static.wixstatic.com/media/fda302_42a4ef7e98554c49954776898225477c~mv2.png',
};

function normalizePublicName(nome: string): string {
  return nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Nominata histórica completa da Loja (1947–2026), já cadastrada no
 * sistema para importação ao banco (`HISTORICAL_BOARD_TERMS_VL6`, fonte:
 * documento da Secretaria): 48 Gestões, com Venerável, 1º e 2º
 * Vigilantes de cada uma. Substituição no meio do mandato vira página
 * própria de cada Venerável (1991/1992, 2007/2008 e 2012/2013), com os
 * Vigilantes do seu trecho — memória virtual sem apagar ninguém.
 */
function historicalPublicGestoes(): PublicGestao[] {
  const gestoes: PublicGestao[] = [];
  for (const term of HISTORICAL_BOARD_TERMS_VL6) {
    const veneraveis = term.segments.filter((segment) => segment.cargo === 'veneravel_mestre');
    for (const [indice, veneravel] of veneraveis.entries()) {
      const inicio = new Date(`${veneravel.dataInicio}T12:00:00.000Z`);
      const fim = new Date(`${veneravel.dataFim}T12:00:00.000Z`);
      const diretoria = (['veneravel_mestre', 'primeiro_vigilante', 'segundo_vigilante'] as const)
        .map((cargo) => {
          const segment = term.segments.find(
            (item) =>
              item.cargo === cargo &&
              new Date(`${item.dataInicio}T12:00:00.000Z`) <= fim &&
              new Date(`${item.dataFim}T12:00:00.000Z`) >= inicio &&
              (cargo !== 'veneravel_mestre' || item.nomeCompleto === veneravel.nomeCompleto),
          );
          if (!segment) return null;
          return {
            cargo,
            cargoLabel: getBoardPositionLabel(cargo),
            nome: segment.nomeCompleto,
            fotoUrl:
              cargo === 'veneravel_mestre'
                ? (EX_VENERAVEL_PHOTO_BY_GESTAO_NOME[`${term.nome}-${segment.nomeCompleto}`] ??
                  null)
                : null,
          };
        })
        .filter((seat): seat is NonNullable<typeof seat> => seat !== null);
      gestoes.push({
        id: `nominata-${term.nome}-${veneravel.nomeCompleto}`,
        slug: gestaoSlug(term.nome),
        nome: term.nome,
        periodoInicio: inicio.toISOString(),
        periodoFim: fim.toISOString(),
        vigente: false,
        veneravelNome: veneravel.nomeCompleto,
        veneravelFotoUrl:
          diretoria.find((seat) => seat.cargo === 'veneravel_mestre')?.fotoUrl ?? null,
        logoUrl: null,
        veneravelInstagram: null,
        // Só quem assumiu depois do início recebe a nota; quem abriu
        // o mandato não é substituição (correção de Luís, 16/12/2026).
        nota:
          indice > 0
            ? `Assumiu no meio do mandato, em ${new Intl.DateTimeFormat('pt-BR', {
                month: 'long',
                year: 'numeric',
                timeZone: 'UTC',
              }).format(inicio)}.`
            : null,
        diretoria,
        comissoes: [],
      });
    }
  }
  return gestoes;
}

/**
 * Interligação completa (Luís, 16/12/2026): o banco do Portal manda —
 * diretoria, comissões, fotos e datas cadastradas têm prioridade. A
 * nominata histórica e a galeria pública só completam o que faltar:
 * Gestões antigas que ainda não vieram do cadastro, Vigilantes sem
 * lançamento e capas já públicas. Nada é retirado nem duplicado.
 */
function mergePublicGestoes(doBanco: PublicGestao[]): PublicGestao[] {
  const merged = historicalPublicGestoes();
  const byNome = new Map<string, PublicGestao[]>();
  for (const gestao of merged) {
    const list = byNome.get(gestao.nome) ?? [];
    list.push(gestao);
    byNome.set(gestao.nome, list);
  }
  for (const gestao of doBanco) {
    const candidatas = byNome.get(gestao.nome) ?? [];
    const alvo =
      candidatas.find(
        (item) =>
          gestao.veneravelNome &&
          normalizePublicName(item.veneravelNome ?? '') ===
            normalizePublicName(gestao.veneravelNome),
      ) ?? (candidatas.length === 1 ? candidatas[0] : undefined);
    if (!alvo && candidatas.length > 1) {
      // Cadastro sem Venerável resolvido numa Gestão com substituição:
      // cargos/comissões vão para o trecho oficial (último), sem duplicar.
      const oficial = candidatas[candidatas.length - 1]!;
      oficial.diretoria = [
        ...gestao.diretoria,
        ...oficial.diretoria.filter(
          (seat) => !gestao.diretoria.some((item) => item.cargo === seat.cargo),
        ),
      ];
      oficial.comissoes = gestao.comissoes;
      continue;
    }
    if (!alvo) {
      // Gestão do banco fora da nominata (ex.: a vigente): entra inteira,
      // completando as Luzes pela galeria quando o cadastro falhar.
      const daGaleria = EX_VENERAVEIS_GESTOES.find((item) => item.gestao === gestao.nome);
      merged.push(
        completeVigenteLuzes({
          ...gestao,
          veneravelNome: gestao.veneravelNome ?? daGaleria?.nome ?? null,
          nota: null,
        }),
      );
      continue;
    }
    const seats = [...gestao.diretoria];
    for (const seat of alvo.diretoria) {
      const jaTem = seats.some(
        (item) =>
          item.cargo === seat.cargo &&
          normalizePublicName(item.nome) === normalizePublicName(seat.nome),
      );
      const cargoJaTem = seats.some((item) => item.cargo === seat.cargo);
      // Vigilante/Venerável da nominata só entra se o banco não tiver
      // esse cargo nesta Gestão; demais cargos do banco ficam todos.
      if (!jaTem && !cargoJaTem) seats.push(seat);
    }
    alvo.id = gestao.id;
    // Em substituição, cada trecho mantém suas datas da nominata; nas
    // demais, início/fim do Cadastro de Gestões mandam.
    if (candidatas.length === 1) {
      alvo.periodoInicio = gestao.periodoInicio;
      alvo.periodoFim = gestao.periodoFim;
    }
    alvo.vigente = gestao.vigente;
    alvo.veneravelNome = gestao.veneravelNome ?? alvo.veneravelNome;
    alvo.veneravelFotoUrl = gestao.veneravelFotoUrl ?? alvo.veneravelFotoUrl;
    alvo.logoUrl = gestao.logoUrl ?? alvo.logoUrl;
    alvo.veneravelInstagram = gestao.veneravelInstagram ?? alvo.veneravelInstagram;
    // A nota precisa é a da nominata (só quem assumiu no meio).
    alvo.diretoria = seats.map((seat) =>
      seat.cargo === 'veneravel_mestre' && !seat.fotoUrl
        ? { ...seat, fotoUrl: alvo.veneravelFotoUrl }
        : seat,
    );
    alvo.comissoes = gestao.comissoes;
  }
  return dedupeGestaoSlugs(
    merged.sort(
      (a, b) =>
        Number(b.vigente) - Number(a.vigente) ||
        new Date(b.periodoInicio).getTime() - new Date(a.periodoInicio).getTime(),
    ),
  );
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
    const sufixo = nome.length > 1 ? `${nome[0]}-${nome[nome.length - 1]}` : (nome[0] ?? 'outra');
    let slug = `${gestao.slug}-${sufixo}`;
    let contador = 2;
    while (usados.has(slug)) slug = `${gestao.slug}-${sufixo}-${contador++}`;
    usados.add(slug);
    return { ...gestao, slug };
  });
}

function vigenteFallbackGestao(): PublicGestao {
  return {
    id: 'galeria-2026/2027-Dino Moraes de Sousa',
    slug: '2026-2027',
    nome: '2026/2027',
    periodoInicio: new Date(Date.UTC(2026, 5, 12, 12)).toISOString(),
    periodoFim: new Date(Date.UTC(2027, 5, 11, 12)).toISOString(),
    vigente: true,
    veneravelNome: 'Dino Moraes de Sousa',
    veneravelFotoUrl: null,
    logoUrl: 'https://static.wixstatic.com/media/fda302_6d1ff9698e0440dbb7c06407e899c271~mv2.webp',
    veneravelInstagram: null,
    nota: null,
    diretoria: [
      {
        cargo: 'veneravel_mestre',
        cargoLabel: getBoardPositionLabel('veneravel_mestre'),
        nome: 'Dino Moraes de Sousa',
        fotoUrl: null,
      },
      {
        cargo: 'primeiro_vigilante',
        cargoLabel: getBoardPositionLabel('primeiro_vigilante'),
        nome: 'Evando Carmo Peres',
        fotoUrl: null,
      },
      {
        cargo: 'segundo_vigilante',
        cargoLabel: getBoardPositionLabel('segundo_vigilante'),
        nome: 'Gilson Borges Mendonça',
        fotoUrl: null,
      },
    ],
    comissoes: [],
  };
}

/**
 * A Gestão vigente conhecida completa as Luzes quando o cadastro de
 * cargos ainda não trouxe os lançamentos. Nome e cargo vêm da Gestão
 * atual já pública; foto só entra pelo perfil do Irmão quando houver.
 */
function completeVigenteLuzes(gestao: PublicGestao): PublicGestao {
  if (!gestao.vigente) return gestao;
  const fallback = vigenteFallbackGestao();
  const diretoria = [...gestao.diretoria];
  for (const seat of fallback.diretoria) {
    if (!diretoria.some((item) => item.cargo === seat.cargo)) diretoria.push(seat);
  }
  return {
    ...gestao,
    veneravelNome: gestao.veneravelNome ?? fallback.veneravelNome,
    logoUrl: gestao.logoUrl ?? fallback.logoUrl,
    diretoria,
  };
}

/**
 * Reserva honesta quando o cadastro não responde: nominata histórica
 * completa + vigente conhecida, em vez de tela vazia ou galeria curta.
 * Cargos além das Luzes não são inventados e voltam do cadastro assim
 * que ele responder.
 */
function fallbackGestoesFromExVeneraveis(): PublicGestao[] {
  return mergePublicGestoes([vigenteFallbackGestao()]);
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
        logoUrl: null,
        veneravelInstagram: null,
        nota: null,
        diretoria: [],
        comissoes: [],
      }),
    ),
  );
  return mergePublicGestoes(gestoes);
}

const readPublicGestoesShared = unstable_cache(readPublicGestoes, ['public-home-gestoes-v12'], {
  revalidate: GESTOES_REVALIDATE_SECONDS,
  tags: [PUBLIC_HOME_CACHE_TAG, TAG_DA_PARTE.gestoes],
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
    const blocks = await readPublicHomeBlocks(current.tenant.id);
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

type PublicEditorialBlock = Pick<PublicHomeBlocks, 'noticias' | 'palavras' | 'palavraAtualHtml'> & {
  /** Hora da próxima Palavra agendada: quando passa, a visita relê e publica. */
  proximaAgendada: string | null;
};

// Cada bloco da página tem cache e etiqueta próprios (20/12/2026): publicar
// uma Notícia relê só as Notícias, mexer na agenda relê só a agenda.
// Dentro do cache a leitura não engole erro: falha de banco (cota) nunca
// fica guardada como bloco vazio; quem junta os blocos trata a falha.

async function readPublicGestaoVigente(tenantId: string): Promise<PublicGestao | null> {
  const container = createServerContainer();
  const activeTerm = await container.repositories.boardTerm.findActive(tenantId);
  return activeTerm ? loadGestao(container, activeTerm, true) : null;
}

/** `_marca` só separa entradas do cache (ver `comPalavrasEmDia`). */
async function readPublicEditorialBlock(
  tenantId: string,
  _marca: string,
): Promise<PublicEditorialBlock> {
  const container = createServerContainer();
  const { proximaAgendada } = await publicarAgendadosEInformarProxima(container, tenantId);
  const newsPage = await container.useCases.listPublishedNews.execute(tenantId, { limit: 80 });
  const { noticias, palavras } = selectPublicEditorial(newsPage.items as never[]);
  // Texto inteiro só da Palavra mais recente, para leitura completa no
  // pop-up da página inicial sem sair dela (pedido de Luís, 16/12/2026).
  // Sanitizado igual à página de leitura; as demais Palavras continuam
  // só com resumo na lista, sem pesar o cache.
  const palavraAtual = palavras[0]
    ? (
        newsPage.items as {
          slug: string;
          conteudoHtml: string;
          conteudoPublicoHtml?: string | null;
        }[]
      ).find((item) => item.slug.trim() === palavras[0]!.slug)
    : undefined;
  return {
    proximaAgendada,
    noticias,
    palavras,
    palavraAtualHtml: palavraAtual
      ? sanitizePublicHtml(palavraAtual.conteudoPublicoHtml?.trim() || palavraAtual.conteudoHtml)
      : null,
  };
}

async function readPublicAgendaBlock(tenantId: string): Promise<PublicAgendaItem[]> {
  const container = createServerContainer();
  const eventsPage = await container.repositories.event.listUpcoming(tenantId, new Date(), {
    limit: 30,
  });
  return selectPublicAgenda(eventsPage.items.filter(acontecimentoNaAgenda) as never[]);
}

async function readPublicGalleryBlock(tenantId: string): Promise<PublicGalleryItem[]> {
  const container = createServerContainer();
  const mediaPage = await container.repositories.archiveMedia.findByTenant(tenantId, { limit: 48 });
  return selectPublicGallery(mediaPage.items as never[]);
}

const readPublicGestaoVigenteShared = unstable_cache(
  readPublicGestaoVigente,
  ['public-home-vigente-v2'],
  { revalidate: GESTOES_REVALIDATE_SECONDS, tags: [PUBLIC_HOME_CACHE_TAG, TAG_DA_PARTE.gestoes] },
);
const readPublicEditorialBlockShared = unstable_cache(
  readPublicEditorialBlock,
  ['public-home-editorial-v2'],
  { revalidate: DETAIL_REVALIDATE_SECONDS, tags: [PUBLIC_HOME_CACHE_TAG, TAG_DA_PARTE.editorial] },
);
// A agenda fica com 1 hora: evento que já passou sai da lista sozinho.
const readPublicAgendaBlockShared = unstable_cache(
  readPublicAgendaBlock,
  ['public-home-agenda-v1'],
  { revalidate: HOME_REVALIDATE_SECONDS, tags: [PUBLIC_HOME_CACHE_TAG, TAG_DA_PARTE.agenda] },
);
const readPublicGalleryBlockShared = unstable_cache(
  readPublicGalleryBlock,
  ['public-home-galeria-v1'],
  { revalidate: DETAIL_REVALIDATE_SECONDS, tags: [PUBLIC_HOME_CACHE_TAG, TAG_DA_PARTE.acervo] },
);

/** Sentinela de falha: distingue "banco indisponível" de "bloco vazio". */
const FALHOU = Symbol('falhou');

async function orFalha<T>(promise: Promise<T>): Promise<T | typeof FALHOU> {
  try {
    return await promise;
  } catch {
    return FALHOU;
  }
}

async function readPublicHomeBlocks(tenantId: string): Promise<PublicHomeBlocks> {
  // Cada bloco isolado: se uma parte falhar (ex.: cota do Firestore), as
  // demais e a página continuam de pé.
  const [vigente, editorial, agenda, galeria] = await Promise.all([
    orFalha(readPublicGestaoVigenteShared(tenantId)),
    orFalha(comPalavrasEmDia((marca) => readPublicEditorialBlockShared(tenantId, marca))),
    orFalha(readPublicAgendaBlockShared(tenantId)),
    orFalha(readPublicGalleryBlockShared(tenantId)),
  ]);
  // Gestão e Notícias fora do ar juntas é banco indisponível: lançar faz a
  // página usar a reserva por 15 minutos em vez de martelar o banco.
  if (vigente === FALHOU && editorial === FALHOU) {
    throw new Error('Página pública sem dados do banco.');
  }
  const editorialOk = editorial === FALHOU ? null : editorial;
  return {
    gestaoVigente: completeVigenteLuzes(
      vigente === FALHOU || !vigente ? vigenteFallbackGestao() : vigente,
    ),
    noticias: editorialOk?.noticias ?? [],
    palavras: editorialOk?.palavras ?? [],
    palavraAtualHtml: editorialOk?.palavraAtualHtml ?? null,
    agenda: agenda === FALHOU ? [] : agenda,
    galeria: galeria === FALHOU ? [] : galeria,
  };
}

/** Leitura pública de uma matéria pelo slug, na editoria certa. */
export interface AssinaturaDaPalavra {
  veneravelNome: string;
  gestaoNome: string | null;
  /** Foto oficial do Venerável da época, para o topo da leitura. */
  fotoUrl: string | null;
}

/**
 * Quem assina a Palavra pela data de publicação (Luís, 16/12/2026): o
 * Venerável e a Gestão da época, com a foto oficial. Sem Gestão da época
 * vale a vigente; sem cadastro, quem chama usa a assinatura guardada no
 * texto como reserva.
 */
export async function assinaturaDaPalavra(
  dataPublicacao: string | Date | null | undefined,
  vigente?: PublicGestao | null,
): Promise<AssinaturaDaPalavra | null> {
  const gestoes = await safe(loadPublicGestoes(), [] as PublicGestao[]);
  const publicadaEm = dataPublicacao ? new Date(dataPublicacao).getTime() : null;
  const daEpoca =
    publicadaEm === null
      ? null
      : (gestoes.find((gestao) => dentroDoPeriodo(gestao, new Date(publicadaEm))) ?? null);
  const gestao = daEpoca ?? vigente ?? gestoes.find((item) => item.vigente) ?? null;
  if (!gestao?.veneravelNome) return null;
  return {
    veneravelNome: gestao.veneravelNome,
    gestaoNome: gestao.nome,
    fotoUrl: gestao.veneravelFotoUrl,
  };
}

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
  const assinatura =
    categoria === 'Palavra do Venerável'
      ? await assinaturaDaPalavra(detail.item.dataPublicacao, data.gestaoVigente)
      : null;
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
  ['public-home-detail-v4'],
  { revalidate: DETAIL_REVALIDATE_SECONDS, tags: [PUBLIC_HOME_CACHE_TAG, TAG_DA_PARTE.editorial] },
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
      (event) =>
        !event.deletedAt &&
        acontecimentoPublicado(event) &&
        event.nivelAcesso === 'publico' &&
        event.tipo !== 'sessao',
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
  ['public-home-gestao-eventos-v2'],
  { revalidate: DETAIL_REVALIDATE_SECONDS, tags: [PUBLIC_HOME_CACHE_TAG, TAG_DA_PARTE.agenda] },
);

/**
 * Gestões com Palavra ou Notícias publicadas no período, para a ficha em
 * pop-up só oferecer a página inteira a quem tem o que mostrar nela.
 */
export async function gestoesComMais(): Promise<Set<string>> {
  const [gestoes, home] = await Promise.all([
    safe(loadPublicGestoes(), [] as PublicGestao[]),
    safe(loadPublicHome(), FALLBACK_HOME),
  ]);
  const materias = [...home.noticias, ...home.palavras];
  return new Set(
    gestoes
      .filter(
        (gestao) =>
          editorialInGestaoPeriod(materias, gestao.periodoInicio, gestao.periodoFim).length > 0,
      )
      .map((gestao) => gestao.slug),
  );
}

/** Matéria que alguém marcou para entrar em uma biografia (31/12/2026). */
export interface PublicMateriaDaBiografia {
  /** `gestao` ou o endereço da página do Irmão. */
  biografiaDe: string;
  titulo: string;
  href: string;
  dataPublicacao: string | null;
}

const readMateriasDasBiografiasShared = unstable_cache(
  async (tenantId: string): Promise<PublicMateriaDaBiografia[]> => {
    const marcadas = await createServerContainer().repositories.news.listParaBiografias(tenantId);
    return marcadas.flatMap((news) => {
      const item = toPublicEditorialItem(news as never);
      return item && news.biografiaDe
        ? [
            {
              biografiaDe: news.biografiaDe,
              titulo: item.titulo,
              href: item.href,
              dataPublicacao: item.dataPublicacao,
            },
          ]
        : [];
    });
  },
  ['public-materias-das-biografias-v1'],
  { revalidate: DETAIL_REVALIDATE_SECONDS, tags: [PUBLIC_HOME_CACHE_TAG, TAG_DA_PARTE.editorial] },
);

export async function loadMateriasDasBiografias(
  tenantId: string,
): Promise<PublicMateriaDaBiografia[]> {
  return safe(readMateriasDasBiografiasShared(tenantId), []);
}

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

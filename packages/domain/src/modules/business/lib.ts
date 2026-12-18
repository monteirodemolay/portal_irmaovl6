import type {
  ActivityRole,
  BusinessActivity,
  BusinessJob,
  BusinessPage,
  BusinessPageKind,
  BusinessResume,
} from './entities';
import { isPublicKind } from './entities';

/** Minúsculas e sem acento, para busca tolerante ("orcamento" acha "orçamento"). */
export function normalizeText(value: string | null | undefined): string {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** Mês corrente no fuso de Brasília, no formato AAAA-MM. */
export function monthKey(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(date);
  const year = parts.find((p) => p.type === 'year')?.value ?? '0000';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  return `${year}-${month}`;
}

export function isLivePage(page: Pick<BusinessPage, 'deletedAt' | 'ativo'>): boolean {
  return page.deletedAt === null && page.ativo !== false;
}

export function isActiveActivity(activity: BusinessActivity): boolean {
  return activity.deletedAt === null && !activity.encerrada;
}

export function atendeSus(activity: Pick<BusinessActivity, 'locais'>): boolean {
  return activity.locais.some((local) => local.regime === 'publico');
}

export function hasBenefit(page: BusinessPage): boolean {
  if (isPublicKind(page.tipo) || !page.beneficio) return false;
  const b = page.beneficio;
  return Boolean(b.percentual || b.condicao?.trim() || b.texto?.trim());
}

export function benefitHeadline(page: BusinessPage): string | null {
  if (!hasBenefit(page)) return null;
  const b = page.beneficio!;
  if (b.percentual) return `${b.percentual}% de desconto`;
  return b.condicao?.trim() || b.texto?.trim() || null;
}

export interface BusinessSearchFilters {
  termo?: string;
  tipo?: BusinessPageKind | 'todos';
  categoria?: string;
  cidade?: string;
  somenteBeneficio?: boolean;
  somenteSus?: boolean;
}

/**
 * Busca nas páginas vivas: nome, categoria, linha de fornecimento, sobre,
 * produtos publicados, regiões e as ocupações dos Irmãos vinculados.
 * Ordem: nome que começa com o termo, depois o restante por nome.
 */
export function searchPages(
  pages: BusinessPage[],
  activities: BusinessActivity[],
  filters: BusinessSearchFilters,
): BusinessPage[] {
  const termo = normalizeText(filters.termo);
  const cidade = normalizeText(filters.cidade);
  const categoria = normalizeText(filters.categoria);
  const ativasPorPagina = new Map<string, BusinessActivity[]>();
  for (const a of activities) {
    if (!isActiveActivity(a)) continue;
    const ids = new Set<string>();
    if (a.pageId) ids.add(a.pageId);
    for (const local of a.locais) if (local.pageId) ids.add(local.pageId);
    for (const id of ids) {
      const lista = ativasPorPagina.get(id) ?? [];
      lista.push(a);
      ativasPorPagina.set(id, lista);
    }
  }

  const result = pages.filter((page) => {
    if (!isLivePage(page)) return false;
    if (filters.tipo && filters.tipo !== 'todos' && page.tipo !== filters.tipo) return false;
    if (categoria && normalizeText(page.categoria) !== categoria) return false;
    if (cidade && !normalizeText(`${page.cidade} ${page.regioesAtendidas}`).includes(cidade))
      return false;
    if (filters.somenteBeneficio && !hasBenefit(page)) return false;
    const vinculadas = ativasPorPagina.get(page.id) ?? [];
    if (filters.somenteSus && !vinculadas.some(atendeSus)) return false;
    if (!termo) return true;
    const alvo = normalizeText(
      [
        page.nome,
        page.categoria,
        page.linhaFornecimento,
        page.sobre,
        page.diferenciais,
        page.regioesAtendidas,
        page.razaoSocial,
        ...page.produtos.filter((p) => p.publicado).map((p) => `${p.nome} ${p.descricao ?? ''}`),
        ...page.unidades.map((u) => u.nome),
        ...vinculadas.map((a) => `${a.ocupacao} ${a.especialidades ?? ''}`),
      ].join(' '),
    );
    return termo.split(/\s+/).every((parte) => alvo.includes(parte));
  });

  return result.sort((a, b) => {
    if (termo) {
      const aStarts = normalizeText(a.nome).startsWith(termo) ? 0 : 1;
      const bStarts = normalizeText(b.nome).startsWith(termo) ? 0 : 1;
      if (aStarts !== bStarts) return aStarts - bStarts;
    }
    return a.nome.localeCompare(b.nome, 'pt-BR');
  });
}

/**
 * Empresa em destaque: sempre sorteada a cada carregamento, nunca escolhida
 * (decisão de Luís, 18/12, para evitar favorecimento). Só páginas com
 * benefício ou loja; órgãos e instituições ficam fora.
 */
export function pickRandomPage(
  pages: BusinessPage[],
  random: () => number = Math.random,
): BusinessPage | null {
  const candidatas = pages.filter((p) => isLivePage(p) && !isPublicKind(p.tipo));
  if (candidatas.length === 0) return null;
  const index = Math.min(candidatas.length - 1, Math.floor(random() * candidatas.length));
  return candidatas[index] ?? null;
}

/** Páginas criadas nos últimos `dias`, mais novas primeiro. */
export function newestPages(pages: BusinessPage[], now: Date, dias = 30, max = 6): BusinessPage[] {
  const limite = now.getTime() - dias * 24 * 60 * 60 * 1000;
  return pages
    .filter((p) => isLivePage(p) && p.createdAt.getTime() >= limite)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, max);
}

export interface PageCompleteness {
  percent: number;
  faltando: string[];
}

/** Indicador "Complete sua página": cada item vale o mesmo. */
export function pageCompleteness(page: BusinessPage): PageCompleteness {
  const publico = isPublicKind(page.tipo);
  const itens: Array<[string, boolean]> = [
    ['logo', Boolean(page.logoUrl)],
    ['categoria', Boolean(page.categoria)],
    ['contato', Boolean(page.telefone || page.whatsapp || page.email)],
    ['endereço', Boolean(page.endereco)],
    ['horário', Boolean(page.horario)],
    ['sobre a empresa', Boolean(page.sobre)],
  ];
  if (!publico) {
    itens.push(
      ['linha de fornecimento', Boolean(page.linhaFornecimento)],
      ['portfólio', page.portfolio.length > 0],
      ['registros', page.registros.length > 0],
      ['catálogo em PDF', Boolean(page.catalogoUrl)],
      ['benefício ao Irmão', hasBenefit(page)],
    );
  } else {
    itens.push(['unidades', page.unidades.length > 0]);
  }
  const feitos = itens.filter(([, ok]) => ok).length;
  return {
    percent: Math.round((feitos / itens.length) * 100),
    faltando: itens.filter(([, ok]) => !ok).map(([nome]) => nome),
  };
}

export function isJobOpen(job: BusinessJob, now: Date): boolean {
  return (
    job.deletedAt === null && job.encerradaEm === null && job.prazo.getTime() >= startOfDay(now)
  );
}

function startOfDay(date: Date): number {
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);
  return d.getTime() - 24 * 60 * 60 * 1000;
}

export const INDICADO_VALIDADE_DIAS = 90;

export function isResumeActive(resume: BusinessResume, now: Date): boolean {
  if (resume.deletedAt !== null) return false;
  if (resume.tipo === 'indicado' && resume.venceEm && resume.venceEm.getTime() < now.getTime())
    return false;
  return true;
}

/** Disponibilidade só aparece a quem a visibilidade escolhida permite. */
export function canSeeAvailability(resume: BusinessResume, viewerPublicaVagas: boolean): boolean {
  if (resume.disponibilidade === 'nao') return false;
  return resume.visibilidadeDisponibilidade === 'irmaos' || viewerPublicaVagas;
}

export type ProfessionalSituation = 'ativo' | 'aposentado' | 'estudante';

/**
 * Linha profissional do perfil: "Aposentado · Engenheiro Agrônomo" ou
 * "Advogado · Sócio na Exemplo · Professor na UniRV".
 */
export function professionalLine(
  profissao: string | null,
  situacao: ProfessionalSituation | null | undefined,
  activities: Array<{ como: ActivityRole; ocupacao: string; pageNome: string | null }>,
): string | null {
  const partes: string[] = [];
  if (situacao === 'aposentado') partes.push('Aposentado');
  if (situacao === 'estudante') partes.push('Estudante');
  if (profissao?.trim()) partes.push(profissao.trim());
  for (const a of activities.slice(0, 3)) {
    if (a.pageNome) partes.push(`${a.ocupacao} na ${a.pageNome}`);
    else if (normalizeText(a.ocupacao) !== normalizeText(profissao)) partes.push(a.ocupacao);
  }
  return partes.length ? partes.join(' · ') : null;
}

export const DEFAULT_BUSINESS_CATEGORIES = [
  'Advocacia',
  'Agronegócio',
  'Alimentação e restaurantes',
  'Arquitetura e engenharia',
  'Automóveis e oficinas',
  'Beleza e estética',
  'Comércio varejista',
  'Construção civil',
  'Consultoria',
  'Contabilidade',
  'Educação',
  'Energia solar',
  'Eventos',
  'Farmácia',
  'Imobiliária',
  'Indústria',
  'Informática e tecnologia',
  'Insumos agrícolas',
  'Máquinas agrícolas',
  'Odontologia',
  'Órgão público',
  'Psicologia',
  'Saúde e medicina',
  'Seguros',
  'Serviços financeiros',
  'Transporte e logística',
  'Veterinária',
] as const;

/** Une a lista padrão com as categorias cadastradas, sem repetir. */
export function mergeCategories(custom: string[]): string[] {
  const vistos = new Map<string, string>();
  for (const nome of [...DEFAULT_BUSINESS_CATEGORIES, ...custom]) {
    const chave = normalizeText(nome);
    if (chave && !vistos.has(chave)) vistos.set(chave, nome.trim());
  }
  return [...vistos.values()].sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

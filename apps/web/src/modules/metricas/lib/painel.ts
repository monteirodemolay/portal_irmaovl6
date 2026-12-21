import { diaEHora } from './colecoes';
import { blocoVazio, type Bloco } from './bloco';
import { ehTelaDaGestao } from './lote';
import { DIAS_DA_SEMANA, rotuloDoCaminho } from './rotulos';

/**
 * Contas do Painel de Métricas (fase 2, aprovado por Luís em 20/12/2026).
 * Funções puras: recebem os dias já carregados e devolvem os números,
 * as comparações e as leituras. Especificação em
 * docs/architecture/31-painel-de-metricas.md.
 */

type Mapa = Record<string, number>;

/** Um dia como o Painel precisa (mesmo formato de `Dia` em leitura.ts). */
export interface DiaDoPainel {
  dia: string;
  semana: number;
  site: Bloco;
  siteIrmaos: Bloco;
  portal: Bloco;
  gestao: Bloco;
}

export const META_ADESAO = 50;
export const DIAS_AFASTADO = 60;
export const BASE_MINIMA_PORCENTAGEM = 20;
/** Dia em que as medições corrigidas começaram a valer o dia inteiro. */
export const INICIO_DAS_MEDICOES_NOVAS = '2026-12-21';
/** Detalhe dia a dia guardado: mês atual e os 3 anteriores. */
export const MESES_DE_DETALHE = 3;

export type TipoPeriodo = 'dias' | 'mes' | 'intervalo';

export interface Periodo {
  tipo: TipoPeriodo;
  /** Dias do período, do mais antigo ao mais novo (AAAA-MM-DD). */
  dias: string[];
  /** Período anterior do mesmo tamanho, logo antes. */
  anterior: string[];
  rotulo: string;
  /** O período numa frase ("nos últimos 30 dias", "em novembro de 2026"). */
  rotuloEm: string;
  rotuloAnterior: string;
  /** Mês (AAAA-MM) quando o período é um mês fechado. */
  mes?: string;
  /** Valores para repetir no endereço (relatórios). */
  busca: Record<string, string>;
}

const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

export function nomeDoMes(mes: string): string {
  const [ano, m] = mes.split('-');
  return `${MESES[Number(m) - 1] ?? m} de ${ano}`;
}

export function dataCurta(dia: string): string {
  const [a, m, d] = dia.split('-');
  return `${d}/${m}/${a}`;
}

function somarDias(dia: string, n: number): string {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function listaEntre(de: string, ate: string): string[] {
  const lista: string[] = [];
  for (let d = de; d <= ate && lista.length < 400; d = somarDias(d, 1)) lista.push(d);
  return lista;
}

function ultimoDiaDoMes(mes: string): string {
  const [a, m] = mes.split('-').map(Number) as [number, number];
  return new Date(Date.UTC(a, m, 0)).toISOString().slice(0, 10);
}

function mesAnterior(mes: string): string {
  const [a, m] = mes.split('-').map(Number) as [number, number];
  const d = new Date(Date.UTC(a, m - 2, 1));
  return d.toISOString().slice(0, 7);
}

/** Primeiro dia que ainda tem detalhe guardado. */
export function primeiroDiaComDetalhe(hoje: string): string {
  let mes = hoje.slice(0, 7);
  for (let i = 0; i < MESES_DE_DETALHE; i++) mes = mesAnterior(mes);
  return `${mes}-01`;
}

const DIA_VALIDO = /^\d{4}-\d{2}-\d{2}$/;
const MES_VALIDO = /^\d{4}-\d{2}$/;

/**
 * Lê o período do endereço: `?dias=7|30|90`, `?mes=AAAA-MM` ou
 * `?de=AAAA-MM-DD&ate=AAAA-MM-DD` (dentro do detalhe guardado). Qualquer
 * valor estranho volta para os últimos 30 dias.
 */
export function lerPeriodo(
  busca: Record<string, string | string[] | undefined>,
  agora = new Date(),
): Periodo {
  const valor = (k: string) => {
    const v = busca[k];
    return Array.isArray(v) ? v[0] : v;
  };
  const hoje = diaEHora(agora).dia;
  const minimo = primeiroDiaComDetalhe(hoje);

  const mes = valor('mes');
  if (mes && MES_VALIDO.test(mes) && mes <= hoje.slice(0, 7)) {
    const fim = mes === hoje.slice(0, 7) ? hoje : ultimoDiaDoMes(mes);
    const dias = listaEntre(`${mes}-01`, fim);
    const ant = mesAnterior(mes);
    const anterior = listaEntre(`${ant}-01`, ultimoDiaDoMes(ant)).slice(0, dias.length);
    return {
      tipo: 'mes',
      dias,
      anterior,
      mes,
      rotulo: nomeDoMes(mes),
      rotuloEm: `em ${nomeDoMes(mes)}`,
      rotuloAnterior: nomeDoMes(ant),
      busca: { mes },
    };
  }

  const de = valor('de');
  const ate = valor('ate');
  if (de && ate && DIA_VALIDO.test(de) && DIA_VALIDO.test(ate)) {
    const inicio = de < minimo ? minimo : de;
    const fim = ate > hoje ? hoje : ate;
    if (inicio <= fim) {
      const dias = listaEntre(inicio, fim);
      const anterior = listaEntre(somarDias(inicio, -dias.length), somarDias(inicio, -1));
      return {
        tipo: 'intervalo',
        dias,
        anterior,
        rotulo: `${dataCurta(inicio)} a ${dataCurta(fim)}`,
        rotuloEm: `de ${dataCurta(inicio)} a ${dataCurta(fim)}`,
        rotuloAnterior: `os ${dias.length} dias anteriores`,
        busca: { de: inicio, ate: fim },
      };
    }
  }

  const n = Number(valor('dias'));
  const quantos = n === 7 || n === 90 ? n : 30;
  const dias = listaEntre(somarDias(hoje, -(quantos - 1)), hoje);
  const anterior = listaEntre(somarDias(hoje, -(2 * quantos - 1)), somarDias(hoje, -quantos));
  return {
    tipo: 'dias',
    dias,
    anterior,
    rotulo: `os últimos ${quantos} dias`,
    rotuloEm: `nos últimos ${quantos} dias`,
    rotuloAnterior: `os ${quantos} dias anteriores`,
    busca: { dias: String(quantos) },
  };
}

/** Variação contra o período anterior, já com a regra da base mínima. */
export type Variacao =
  | { tipo: 'sem-base' }
  | { tipo: 'numero'; diferenca: number; anterior: number }
  | { tipo: 'porcentagem'; porcentagem: number; anterior: number };

export function variacao(atual: number, anterior: number | null): Variacao {
  if (anterior === null) return { tipo: 'sem-base' };
  if (anterior < BASE_MINIMA_PORCENTAGEM) {
    return { tipo: 'numero', diferenca: atual - anterior, anterior };
  }
  return {
    tipo: 'porcentagem',
    porcentagem: Math.round(((atual - anterior) / anterior) * 100),
    anterior,
  };
}

export function textoDaVariacao(v: Variacao, unidade = ''): string {
  if (v.tipo === 'sem-base') return 'sem base para comparar';
  if (v.tipo === 'numero') {
    const sinal = v.diferenca > 0 ? '+' : '';
    if (v.diferenca === 0) return `igual ao período anterior (${v.anterior}${unidade})`;
    return `${sinal}${v.diferenca}${unidade} sobre o período anterior (${v.anterior}${unidade})`;
  }
  if (v.porcentagem === 0) return 'igual ao período anterior';
  return `${v.porcentagem > 0 ? '+' : ''}${v.porcentagem}% sobre o período anterior`;
}

function somarMapa(destino: Mapa, origem: Mapa) {
  for (const [k, v] of Object.entries(origem)) destino[k] = (destino[k] ?? 0) + v;
}

export function somar(blocos: Bloco[]): Bloco {
  const t = blocoVazio();
  for (const b of blocos) {
    t.total += b.total;
    t.visitas += b.visitas;
    t.visitantes += b.visitantes;
    for (const nome of [
      'paginas',
      'horas',
      'tipos',
      'sistemas',
      'navegadores',
      'origens',
      'irmaos',
      'contatos',
      'entradas',
    ] as const) {
      somarMapa(t[nome], b[nome]);
    }
  }
  return t;
}

/** Quantos dias diferentes cada Irmão entrou (Portal, Site logado ou Gestão). */
export function diasPorIrmao(dias: DiaDoPainel[]): Map<string, number> {
  const r = new Map<string, number>();
  for (const d of dias) {
    const doDia = new Set<string>();
    for (const b of [d.portal, d.siteIrmaos, d.gestao]) {
      for (const [id, n] of Object.entries(b.irmaos)) if (n > 0) doDia.add(id);
    }
    for (const id of doDia) r.set(id, (r.get(id) ?? 0) + 1);
  }
  return r;
}

export function tinhaDados(dias: DiaDoPainel[]): boolean {
  return dias.some((d) => d.site.total + d.siteIrmaos.total + d.portal.total + d.gestao.total > 0);
}

export function ordenar(m: Mapa, n = 8): { rotulo: string; valor: number }[] {
  return Object.entries(m)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([rotulo, valor]) => ({ rotulo, valor }));
}

export interface IrmaoDoPainel {
  userId: string;
  nome: string;
  ultimoAcesso: Date | null;
}

export interface Afastado {
  userId: string;
  nome: string;
  ultimoAcesso: Date | null;
  diasSemEntrar: number | null;
}

/** Irmãos com conta sem entrar há 60 dias ou mais, e os que nunca entraram. */
export function afastados(irmaos: IrmaoDoPainel[], agora = new Date()): Afastado[] {
  return irmaos
    .map((i) => ({
      userId: i.userId,
      nome: i.nome,
      ultimoAcesso: i.ultimoAcesso,
      diasSemEntrar: i.ultimoAcesso
        ? Math.floor((agora.getTime() - i.ultimoAcesso.getTime()) / 86_400_000)
        : null,
    }))
    .filter((a) => a.diasSemEntrar === null || a.diasSemEntrar >= DIAS_AFASTADO)
    .sort((a, b) => (b.diasSemEntrar ?? 99_999) - (a.diasSemEntrar ?? 99_999));
}

/** Mapa de calor: [dia da semana][hora] com o total de páginas (Portal e Site juntos). */
export function mapaDeCalor(dias: DiaDoPainel[]): number[][] {
  const m = Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => 0));
  for (const d of dias) {
    const linha = m[d.semana] ?? m[0]!;
    for (const b of [d.site, d.siteIrmaos, d.portal]) {
      for (const [h, n] of Object.entries(b.horas)) {
        const hora = Number(h);
        if (hora >= 0 && hora < 24) linha[hora] = (linha[hora] ?? 0) + n;
      }
    }
  }
  return m;
}

export function horarioDePico(
  m: number[][],
): { semana: number; hora: number; valor: number } | null {
  let melhor: { semana: number; hora: number; valor: number } | null = null;
  m.forEach((linha, semana) =>
    linha.forEach((valor, hora) => {
      if (valor > 0 && (!melhor || valor > melhor.valor)) melhor = { semana, hora, valor };
    }),
  );
  return melhor;
}

/** Páginas que os Irmãos usaram (Portal e Site logado), sem as telas da Gestão. */
export function telasDosIrmaos(total: { portal: Bloco; siteIrmaos: Bloco }, n = 8) {
  const m: Mapa = {};
  for (const b of [total.portal, total.siteIrmaos]) {
    for (const [caminho, v] of Object.entries(b.paginas)) {
      if (ehTelaDaGestao(caminho)) continue;
      const r = rotuloDoCaminho(caminho);
      m[r] = (m[r] ?? 0) + v;
    }
  }
  return ordenar(m, n);
}

export function paginasComNome(m: Mapa, n = 8) {
  const r: Mapa = {};
  for (const [caminho, v] of Object.entries(m)) {
    const rot = rotuloDoCaminho(caminho);
    r[rot] = (r[rot] ?? 0) + v;
  }
  return ordenar(r, n);
}

export function somaDoMapa(m: Mapa): number {
  return Object.values(m).reduce((s, n) => s + n, 0);
}

export interface Comunicacao {
  avisos: Array<{
    id: string;
    titulo: string;
    publicadoEm: string;
    total: number;
    lidas: number;
    pedeCiencia: boolean;
    ciente: number;
  }>;
  eventos: Array<{
    id: string;
    titulo: string;
    data: string;
    confirmados: number;
    recusados: number;
  }>;
}

/** Leitura média dos Avisos do período (em % dos destinatários), ou null sem Avisos. */
export function leituraMedia(c: Comunicacao | null): number | null {
  if (!c) return null;
  const comDestinatarios = c.avisos.filter((a) => a.total > 0);
  if (comDestinatarios.length === 0) return null;
  const total = comDestinatarios.reduce((s, a) => s + a.total, 0);
  const lidas = comDestinatarios.reduce((s, a) => s + a.lidas, 0);
  return Math.round((lidas / total) * 100);
}

export interface Indicadores {
  contas: number;
  irmaosQueEntraram: number;
  adesao: number;
  adesaoAnterior: number | null;
  frequentes: number;
  poucosDias: number;
  visitas: number;
  visitasAnterior: number | null;
  paginasPorVisita: number;
  contatos: number;
  contatosAnterior: number | null;
  leitura: number | null;
  leituraAnterior: number | null;
}

export interface EntradaDosIndicadores {
  dias: DiaDoPainel[];
  anterior: DiaDoPainel[];
  contasAtivas: string[];
  comunicacao: Comunicacao | null;
  comunicacaoAnterior: Comunicacao | null;
}

export function calcularIndicadores(e: EntradaDosIndicadores): Indicadores {
  const contas = new Set(e.contasAtivas);
  const presentes = diasPorIrmao(e.dias);
  const presentesAnt = diasPorIrmao(e.anterior);
  const entraram = [...presentes.keys()].filter((id) => contas.has(id));
  const entraramAnt = [...presentesAnt.keys()].filter((id) => contas.has(id));
  const pct = (n: number) => (contas.size ? Math.round((n / contas.size) * 100) : 0);
  const site = somar(e.dias.map((d) => d.site));
  const siteAnt = somar(e.anterior.map((d) => d.site));
  const temAnterior = tinhaDados(e.anterior);
  return {
    contas: contas.size,
    irmaosQueEntraram: entraram.length,
    adesao: pct(entraram.length),
    adesaoAnterior: temAnterior ? pct(entraramAnt.length) : null,
    frequentes: entraram.filter((id) => (presentes.get(id) ?? 0) >= 4).length,
    poucosDias: entraram.filter((id) => (presentes.get(id) ?? 0) < 4).length,
    visitas: site.visitas,
    visitasAnterior: temAnterior ? siteAnt.visitas : null,
    paginasPorVisita: site.visitas ? Math.round((site.total / site.visitas) * 10) / 10 : 0,
    contatos: somaDoMapa(site.contatos),
    contatosAnterior: temAnterior ? somaDoMapa(siteAnt.contatos) : null,
    leitura: leituraMedia(e.comunicacao),
    leituraAnterior: leituraMedia(e.comunicacaoAnterior),
  };
}

/**
 * Leituras do período, escritas por regras fixas (sem IA). Cada frase só
 * aparece quando há dado para ela.
 */
export function escreverLeituras(args: {
  ind: Indicadores;
  site: Bloco;
  pico: { semana: number; hora: number } | null;
  afastados: number;
  periodo: Periodo;
}): string[] {
  const { ind, site, pico, periodo } = args;
  const frases: string[] = [];
  if (ind.contas > 0) {
    const meta =
      ind.adesao >= META_ADESAO
        ? `acima da meta de ${META_ADESAO}%`
        : `abaixo da meta de ${META_ADESAO}%`;
    frases.push(
      `${ind.adesao}% dos Irmãos com conta entraram ${periodo.rotuloEm} (${ind.irmaosQueEntraram} de ${ind.contas}), ${meta}.`,
    );
  }
  const origem = ordenar(site.origens, 1)[0];
  const v = variacao(ind.visitas, ind.visitasAnterior);
  if (ind.visitas > 0) {
    let frase =
      v.tipo === 'porcentagem' && v.porcentagem !== 0
        ? `As visitas do público ${v.porcentagem > 0 ? 'subiram' : 'caíram'} ${Math.abs(v.porcentagem)}% sobre ${periodo.rotuloAnterior}`
        : `O Site recebeu ${ind.visitas} ${ind.visitas === 1 ? 'visita' : 'visitas'} do público`;
    if (origem) {
      frase +=
        origem.rotulo === 'Direto'
          ? ', e a maior parte chegou direto, sem vir de outro site'
          : `, e a maior parte veio de ${origem.rotulo}`;
    }
    frases.push(`${frase}.`);
  }
  if (ind.contatos > 0) {
    const canal = ordenar(site.contatos, 1)[0];
    frases.push(
      `${ind.contatos} ${ind.contatos === 1 ? 'pessoa buscou' : 'pessoas buscaram'} contato pelo Site${canal ? `, a maioria por ${canal.rotulo}` : ''}.`,
    );
  }
  if (pico) {
    const dia = (DIAS_DA_SEMANA[pico.semana] ?? '').toLowerCase();
    const artigo = pico.semana === 0 || pico.semana === 6 ? 'no' : 'na';
    frases.push(`O maior movimento é ${artigo} ${dia}, por volta das ${pico.hora}h.`);
  }
  if (ind.leitura !== null) {
    frases.push(`Os Avisos do período foram lidos por ${ind.leitura}% dos destinatários.`);
  }
  if (args.afastados > 0) {
    frases.push(
      `${args.afastados} ${args.afastados === 1 ? 'Irmão está' : 'Irmãos estão'} sem entrar há ${DIAS_AFASTADO} dias ou mais, ou nunca entraram.`,
    );
  }
  if (periodo.dias[0] && periodo.dias[0] < INICIO_DAS_MEDICOES_NOVAS) {
    frases.push(
      'Até 20/12/2026 a contagem misturava telas da Gestão e Irmãos no Site com o público; os números daquele período são aproximados.',
    );
  }
  return frases;
}

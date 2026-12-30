/**
 * Regras puras do perfil do Irmão visto por outro Irmão (mock-up aprovado
 * em 18/12/2026): linha do tempo maçônica, números em destaque, "Em comum
 * com você" e cartão de contato (vCard). Só recebe o que o perfil público
 * já entrega, então nada aqui amplia o que um Irmão vê do outro.
 */

import type { OrigemMaconicaDTO } from '@vl6/domain';
import { getBoardPositionLabel } from '@vl6/shared';

export interface MarcoCaminho {
  chave: string;
  data: Date;
  ano: number;
  titulo: string;
  detalhe: string;
  tipo: 'cerimonia' | 'ingresso' | 'cargo' | 'comissao' | 'memoria';
  atual: boolean;
  /** Linha de cima do marco: data completa da cerimônia ou Gestão do cargo. */
  quando: string;
  gestaoId?: string;
}

interface CargoPublico {
  cargo: string;
  gestaoId: string;
  gestaoNome: string;
  dataInicio: Date;
  dataFim: Date | null;
}

export interface TrajetoriaPublica {
  dataIniciacao: Date | null;
  dataElevacao: Date | null;
  dataExaltacao: Date | null;
  origem?: OrigemMaconicaDTO | null;
  cargos: CargoPublico[];
  comissoes: Array<{ nome: string; gestaoNome: string; dataInicio: Date; dataFim: Date | null }>;
}

function comoData(v: Date | string | null | undefined): Date | null {
  if (!v) return null;
  const d = v instanceof Date ? v : new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

const DATA_LONGA = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
const DATA_CURTA = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'UTC',
});

function periodo(inicio: Date, fim: Date | null, atual: boolean): string {
  if (fim) return `De ${DATA_CURTA.format(inicio)} a ${DATA_CURTA.format(fim)}`;
  return atual ? `Desde ${DATA_CURTA.format(inicio)}` : `Início em ${DATA_CURTA.format(inicio)}`;
}

function gestaoRotulo(nome: string): string {
  return /^gest[aã]o\b/i.test(nome.trim()) ? nome.trim() : `Gestão ${nome.trim()}`;
}

/**
 * Une registros repetidos do mesmo cargo na mesma Gestão (o histórico pode
 * ter o mesmo vínculo gravado em pedaços): fica a data de início mais
 * antiga e o fim mais recente, ou "em curso" se algum pedaço está em curso.
 * Só muda a exibição; o banco não é tocado.
 */
function unirRepetidos<T extends { dataInicio: Date; dataFim: Date | null }>(
  itens: T[],
  chave: (item: T) => string,
): T[] {
  const porChave = new Map<string, T>();
  for (const item of itens) {
    const inicio = comoData(item.dataInicio);
    if (!inicio) continue;
    const fim = comoData(item.dataFim);
    const k = chave(item);
    const atual = porChave.get(k);
    if (!atual) {
      porChave.set(k, { ...item, dataInicio: inicio, dataFim: fim });
      continue;
    }
    const fimAtual = atual.dataFim;
    porChave.set(k, {
      ...atual,
      dataInicio: inicio < atual.dataInicio ? inicio : atual.dataInicio,
      dataFim: !fim || !fimAtual ? null : fim > fimAtual ? fim : fimAtual,
    });
  }
  return [...porChave.values()];
}

/** Linha do tempo do mais recente para o mais antigo. */
export function montarCaminho(
  t: TrajetoriaPublica | null,
  dataIniciacaoCadastro: Date | null,
  dataFalecimento: Date | null,
): MarcoCaminho[] {
  const marcos: MarcoCaminho[] = [];
  const add = (m: Omit<MarcoCaminho, 'ano'>) => marcos.push({ ...m, ano: m.data.getUTCFullYear() });
  const cerimonias = [
    ['iniciacao', t?.dataIniciacao ?? dataIniciacaoCadastro, 'Iniciação', 'Aprendiz Maçom'],
    ['elevacao', t?.dataElevacao, 'Elevação', 'Companheiro Maçom'],
    ['exaltacao', t?.dataExaltacao, 'Exaltação', 'Mestre Maçom'],
  ] as const;
  const origem = t?.origem ?? null;
  const ondeIniciou = origem
    ? [origem.loja, origem.oriente ? `Oriente de ${origem.oriente}` : null, origem.potencia]
        .filter(Boolean)
        .join(' · ')
    : '';
  for (const [chave, valor, titulo, grau] of cerimonias) {
    const data = comoData(valor);
    // A Loja de iniciação é conhecida; das outras cerimônias só se sabe que
    // foram antes do ingresso, então não se afirma o nome da Loja.
    const detalhe = !origem?.fora[chave]
      ? grau
      : `${grau} · ${chave === 'iniciacao' ? ondeIniciou : 'antes do ingresso na nossa Loja'}`;
    if (data)
      add({
        chave,
        data,
        titulo,
        detalhe,
        tipo: 'cerimonia',
        atual: false,
        quando: DATA_LONGA.format(data),
      });
  }
  const ingresso = comoData(origem?.dataIngresso);
  if (ingresso)
    add({
      chave: 'ingresso',
      data: ingresso,
      titulo: 'Ingresso na nossa Loja',
      detalhe: `Iniciou em ${origem!.loja}`,
      tipo: 'ingresso',
      atual: false,
      quando: DATA_LONGA.format(ingresso),
    });
  const cargos = unirRepetidos(t?.cargos ?? [], (c) => `${c.gestaoId}|${c.cargo}`);
  for (const c of cargos) {
    const atual = !c.dataFim && !dataFalecimento;
    add({
      chave: `cargo-${c.gestaoId}-${c.cargo}`,
      data: c.dataInicio,
      titulo: getBoardPositionLabel(c.cargo),
      detalhe: periodo(c.dataInicio, c.dataFim, atual),
      tipo: 'cargo',
      atual,
      quando: gestaoRotulo(c.gestaoNome),
      gestaoId: c.gestaoId,
    });
  }
  const comissoes = unirRepetidos(t?.comissoes ?? [], (c) => `${c.gestaoNome}|${c.nome}`);
  for (const c of comissoes) {
    const atual = !c.dataFim && !dataFalecimento;
    add({
      chave: `comissao-${c.gestaoNome}-${c.nome}`,
      data: c.dataInicio,
      titulo: c.nome,
      detalhe: `Comissão · ${periodo(c.dataInicio, c.dataFim, atual)}`,
      tipo: 'comissao',
      atual,
      quando: gestaoRotulo(c.gestaoNome),
    });
  }
  const falecimento = comoData(dataFalecimento);
  if (falecimento)
    add({
      chave: 'oriente-eterno',
      data: falecimento,
      titulo: 'Oriente Eterno',
      detalhe: 'In Memoriam',
      tipo: 'memoria',
      atual: false,
      quando: DATA_LONGA.format(falecimento),
    });
  return marcos.sort((a, b) => b.data.getTime() - a.data.getTime());
}

/** Anos completos de Loja, contados até hoje ou até o falecimento. */
export function anosDeLoja(iniciacao: Date | null, ate: Date): number | null {
  const ini = comoData(iniciacao);
  if (!ini || ini > ate) return null;
  let anos = ate.getUTCFullYear() - ini.getUTCFullYear();
  const antesDoAniversario =
    ate.getUTCMonth() < ini.getUTCMonth() ||
    (ate.getUTCMonth() === ini.getUTCMonth() && ate.getUTCDate() < ini.getUTCDate());
  if (antesDoAniversario) anos -= 1;
  return Math.max(anos, 0);
}

/**
 * Número em destaque do perfil. Quem veio de outra Loja conta os anos de Loja
 * pelo ingresso; sem essa data, conta os anos de Maçonaria pela iniciação.
 */
export function tempoDeCasa(
  iniciacao: Date | null,
  origem: OrigemMaconicaDTO | null | undefined,
  ate: Date,
): { valor: number; rotulo: string } | null {
  const ingresso = comoData(origem?.dataIngresso);
  const anos = anosDeLoja(ingresso ?? iniciacao, ate);
  if (anos === null) return null;
  const onde = origem && !ingresso ? 'Maçonaria' : 'Loja';
  return { valor: anos, rotulo: `${anos === 1 ? 'ano' : 'anos'} de ${onde}` };
}

/** Cargos distintos (mesmo cargo na mesma Gestão conta uma vez). */
export function totalDeCargos(cargos: CargoPublico[]): number {
  return new Set(cargos.map((c) => `${c.gestaoId}|${c.cargo}`)).size;
}

function normalizar(v: string | null | undefined): string {
  return (v ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const CERIMONIA: Record<'iniciacao' | 'elevacao' | 'exaltacao', string> = {
  iniciacao: 'Iniciados juntos',
  elevacao: 'Elevados juntos',
  exaltacao: 'Exaltados juntos',
};

export interface DadosDoVisitante {
  memberId: string;
  dataIniciacao: Date | null;
  profissao: string | null;
}

/** Até 3 pontos em comum entre quem vê e o Irmão do perfil. */
export function emComum(
  visitante: DadosDoVisitante | null,
  perfil: {
    memberId: string;
    dataIniciacao: Date | null;
    profissao: string | null;
    irmaosGemeos: Array<{
      tipo: 'iniciacao' | 'elevacao' | 'exaltacao';
      colegas: Array<{ memberId: string }>;
    }>;
  },
): string[] {
  if (!visitante || visitante.memberId === perfil.memberId) return [];
  const itens: string[] = [];
  const gemeos = perfil.irmaosGemeos.filter((g) =>
    g.colegas.some((c) => c.memberId === visitante.memberId),
  );
  for (const g of gemeos) itens.push(CERIMONIA[g.tipo]);
  const a = comoData(visitante.dataIniciacao);
  const b = comoData(perfil.dataIniciacao);
  if (
    a &&
    b &&
    a.getUTCFullYear() === b.getUTCFullYear() &&
    !gemeos.some((g) => g.tipo === 'iniciacao')
  )
    itens.push(`Iniciados em ${b.getUTCFullYear()}`);
  if (
    normalizar(visitante.profissao) &&
    normalizar(visitante.profissao) === normalizar(perfil.profissao)
  )
    itens.push(`Também ${perfil.profissao}`);
  return itens.slice(0, 3);
}

function escaparVcard(v: string): string {
  return v
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/([,;])/g, '\\$1');
}

/** vCard 3.0 só com os contatos que o Irmão autorizou. */
export function montarVcard(d: {
  nome: string;
  telefone: string | null;
  whatsapp: string | null;
  email: string | null;
  profissao: string | null;
  empresa: string | null;
}): string | null {
  if (!d.telefone && !d.whatsapp && !d.email) return null;
  const linhas = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${escaparVcard(`Ir. ${d.nome}`)}`];
  if (d.empresa) linhas.push(`ORG:${escaparVcard(d.empresa)}`);
  if (d.profissao) linhas.push(`TITLE:${escaparVcard(d.profissao)}`);
  if (d.telefone) linhas.push(`TEL;TYPE=VOICE:${d.telefone}`);
  if (d.whatsapp && d.whatsapp !== d.telefone) linhas.push(`TEL;TYPE=CELL:${d.whatsapp}`);
  if (d.email) linhas.push(`EMAIL:${d.email}`);
  linhas.push('NOTE:Loja Verdadeira Luz nº 6', 'END:VCARD');
  return linhas.join('\r\n');
}

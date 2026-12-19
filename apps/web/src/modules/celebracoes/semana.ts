/**
 * Semana fechada da Loja (segunda a domingo), como a fala do Chanceler na
 * sessão de segunda-feira. Tudo em datas civis de São Paulo, representadas
 * por `YYYY-MM-DD`, para não depender do fuso do servidor nem do navegador.
 */
const FUSO = 'America/Sao_Paulo';

export function hojeCivil(agora: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: FUSO,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(agora);
}

function paraUtc(civil: string): Date {
  return new Date(`${civil}T12:00:00Z`);
}

export function somarDias(civil: string, dias: number): string {
  const d = paraUtc(civil);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** Segunda-feira da semana que contém `civil`. */
export function segundaDaSemana(civil: string): string {
  const diaSemana = paraUtc(civil).getUTCDay(); // 0 = domingo
  const recuo = diaSemana === 0 ? 6 : diaSemana - 1;
  return somarDias(civil, -recuo);
}

/** Instante usado como `desde` no caso de uso: segunda às 12h UTC (9h em São Paulo). */
export function desdeDaSemana(segunda: string): Date {
  return paraUtc(segunda);
}

export function validarDataCivil(valor: string | undefined | null): string | null {
  if (!valor || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return null;
  const d = paraUtc(valor);
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

export function civilDe(ano: number, mes: number, dia: number): string {
  return `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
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
const SEMANA_CURTA = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
const SEMANA_LONGA = [
  'domingo',
  'segunda-feira',
  'terça-feira',
  'quarta-feira',
  'quinta-feira',
  'sexta-feira',
  'sábado',
];

export function diaDaSemanaCurto(civil: string): string {
  return SEMANA_CURTA[paraUtc(civil).getUTCDay()]!;
}

export function diaDaSemanaLongo(civil: string): string {
  return SEMANA_LONGA[paraUtc(civil).getUTCDay()]!;
}

/** "14 a 20 de dezembro" ou "28 de dezembro a 3 de janeiro". */
export function rotuloSemana(segunda: string): string {
  const domingo = somarDias(segunda, 6);
  const [, m1, d1] = segunda.split('-').map(Number) as [number, number, number];
  const [, m2, d2] = domingo.split('-').map(Number) as [number, number, number];
  if (m1 === m2) return `${d1} a ${d2} de ${MESES[m2 - 1]}`;
  return `${d1} de ${MESES[m1 - 1]} a ${d2} de ${MESES[m2 - 1]}`;
}

export function rotuloMes(civil: string): string {
  const [ano, mes] = civil.split('-').map(Number) as [number, number];
  return `${MESES[mes - 1]} de ${ano}`;
}

export type Momento = 'passou' | 'hoje' | 'vem';

export function momentoDe(civil: string, hoje: string): Momento {
  if (civil === hoje) return 'hoje';
  return civil < hoje ? 'passou' : 'vem';
}

export function quandoTexto(civil: string, hoje: string): string {
  if (civil === hoje) return 'hoje';
  if (civil === somarDias(hoje, 1)) return 'amanhã';
  if (civil === somarDias(hoje, -1)) return 'ontem';
  return civil < hoje ? 'já passou' : diaDaSemanaLongo(civil);
}

/** Número de WhatsApp para wa.me: só dígitos, com 55 quando faltar o país. */
export function numeroWhatsapp(valor: string | null | undefined): string | null {
  const digitos = (valor ?? '').replace(/\D/g, '');
  if (digitos.length < 10) return null;
  return digitos.startsWith('55') && digitos.length >= 12 ? digitos : `55${digitos}`;
}

export function linkWhatsapp(numero: string | null, texto: string): string {
  const q = `text=${encodeURIComponent(texto)}`;
  return numero ? `https://wa.me/${numero}?${q}` : `https://wa.me/?${q}`;
}

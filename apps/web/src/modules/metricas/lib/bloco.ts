import { textoDaChave } from './lote';

type Mapa = Record<string, number>;

export interface Bloco {
  total: number;
  visitas: number;
  visitantes: number;
  paginas: Mapa;
  horas: Mapa;
  tipos: Mapa;
  sistemas: Mapa;
  navegadores: Mapa;
  origens: Mapa;
  irmaos: Mapa;
  /** Cliques de contato (WhatsApp, E-mail, Telefone, Formulário), sem identificar ninguém. */
  contatos: Mapa;
  /** Página em que cada visita começou (desde 21/12/2026). */
  entradas: Mapa;
}

export function blocoVazio(): Bloco {
  return {
    total: 0,
    visitas: 0,
    visitantes: 0,
    paginas: {},
    horas: {},
    tipos: {},
    sistemas: {},
    navegadores: {},
    origens: {},
    irmaos: {},
    contatos: {},
    entradas: {},
  };
}

export function lerBloco(dado: unknown): Bloco {
  const b = blocoVazio();
  if (!dado || typeof dado !== 'object') return b;
  const o = dado as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === 'number' ? v : 0);
  const mapa = (v: unknown): Mapa => {
    const m: Mapa = {};
    if (v && typeof v === 'object') {
      for (const [k, n] of Object.entries(v as Record<string, unknown>)) {
        const chave = textoDaChave(k);
        m[chave] = (m[chave] ?? 0) + num(n);
      }
    }
    return m;
  };
  return {
    total: num(o.total),
    visitas: num(o.visitas),
    visitantes: num(o.visitantes),
    paginas: mapa(o.paginas),
    horas: mapa(o.horas),
    tipos: mapa(o.tipos),
    sistemas: mapa(o.sistemas),
    navegadores: mapa(o.navegadores),
    origens: mapa(o.origens),
    irmaos: mapa(o.irmaos),
    contatos: mapa(o.contatos),
    entradas: mapa(o.entradas),
  };
}

/**
 * Blocos de cada dia (20/12/2026, fase 1 do Painel):
 * - site: só o público anônimo do vl6.com.br;
 * - siteIrmaos: Irmão logado navegando no Site (não conta como público);
 * - portal: uso do Portal pelos Irmãos, sem as telas da Gestão;
 * - gestao: telas de /admin (trabalho da Administração).
 */
export const NOMES_DOS_BLOCOS = ['site', 'siteIrmaos', 'portal', 'gestao'] as const;
export type NomeDoBloco = (typeof NOMES_DOS_BLOCOS)[number];

/** Nome usado pelo fechamento do mês. */
export const lerBlocoGuardado = lerBloco;

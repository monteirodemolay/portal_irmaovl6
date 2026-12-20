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
  };
}

/** Nome usado pelo fechamento do mês. */
export const lerBlocoGuardado = lerBloco;

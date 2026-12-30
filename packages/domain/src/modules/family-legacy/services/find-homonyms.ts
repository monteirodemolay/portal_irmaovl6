import { normalizeNameForSearch } from '@vl6/shared';

const PARTICULAS = new Set(['da', 'de', 'do', 'das', 'dos', 'e']);
const SUFIXOS = new Set(['filho', 'junior', 'jr', 'neto', 'sobrinho', 'segundo', 'terceiro']);

function partes(nome: string): string[] {
  return normalizeNameForSearch(nome)
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((p) => p && !PARTICULAS.has(p));
}

/**
 * Dois nomes que podem ser da mesma pessoa: todas as palavras do nome mais
 * curto (no mínimo nome e um sobrenome) estão no mais longo, com o mesmo
 * primeiro nome. "Filho", "Júnior" e "Neto" separam gerações: se só um dos
 * dois tem o sufixo, não é o mesmo nome. Só sugere conferência; quem decide
 * se é a mesma pessoa é sempre alguém.
 */
export function nomesParecidos(a: string, b: string): boolean {
  const pa = partes(a);
  const pb = partes(b);
  const sufixos = (p: string[]) => p.filter((x) => SUFIXOS.has(x)).join(' ');
  if (sufixos(pa) !== sufixos(pb)) return false;
  const [curto, longo] = pa.length <= pb.length ? [pa, pb] : [pb, pa];
  if (curto.length < 2 || curto[0] !== longo[0]) return false;
  return curto.every((p) => longo.includes(p));
}

/** Datas de nascimento em anos diferentes provam que não é a mesma pessoa. */
export function nascimentosIncompativeis(
  a: Date | null | undefined,
  b: Date | null | undefined,
): boolean {
  if (!a || !b) return false;
  return new Date(a).toISOString().slice(0, 10) !== new Date(b).toISOString().slice(0, 10);
}

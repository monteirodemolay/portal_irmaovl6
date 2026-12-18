import 'server-only';
import { normalizeText } from '@vl6/domain';
import dados from './cbo-2002.json';

/**
 * Profissões pela Classificação Brasileira de Ocupações (CBO 2002, MTE),
 * com sinônimos. Fonte: dataset aberto datasets-br/cbo, gerado do PDF
 * oficial do Ministério do Trabalho. Busca no servidor, para não mandar
 * a lista inteira (cerca de 10 mil termos) ao celular.
 */
interface CboDados {
  canonicos: Record<string, string>;
  termos: Array<[string, string]>;
}

const base = dados as unknown as CboDados;
const indice = base.termos.map(([termo, codigo]) => ({
  termo,
  codigo,
  chave: normalizeText(termo),
}));

export interface CboSugestao {
  termo: string;
  codigo: string;
  /** Nome oficial da ocupação daquele código (o termo pode ser sinônimo). */
  ocupacao: string;
  sinonimo: boolean;
}

export function buscarCbo(consulta: string, limite = 8): CboSugestao[] {
  const q = normalizeText(consulta);
  if (q.length < 2) return [];
  const partes = q.split(/\s+/);
  const achados: Array<{ termo: string; codigo: string; peso: number }> = [];
  for (const item of indice) {
    if (!partes.every((p) => item.chave.includes(p))) continue;
    const peso = item.chave === q ? 0 : item.chave.startsWith(q) ? 1 : 2;
    achados.push({ termo: item.termo, codigo: item.codigo, peso });
  }
  achados.sort((a, b) => a.peso - b.peso || a.termo.length - b.termo.length);
  const vistos = new Set<string>();
  const saida: CboSugestao[] = [];
  for (const a of achados) {
    const chave = `${a.codigo}|${a.termo}`;
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    const ocupacao = base.canonicos[a.codigo] ?? a.termo;
    saida.push({ termo: a.termo, codigo: a.codigo, ocupacao, sinonimo: ocupacao !== a.termo });
    if (saida.length >= limite) break;
  }
  return saida;
}

export function nomeOficialCbo(codigo: string | null | undefined): string | null {
  if (!codigo) return null;
  return base.canonicos[codigo] ?? null;
}

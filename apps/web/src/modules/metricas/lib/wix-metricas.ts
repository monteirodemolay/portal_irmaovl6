import 'server-only';

/**
 * Banco das Métricas no CMS do Wix (decisão de Luís em 20/12/2026): as
 * contagens saem do Firestore e vão para 4 coleções privadas do site
 * www.vl6.com.br. Gravar no Wix não gasta cota diária; o único limite é o
 * número de itens do plano, e o Portal mantém só uns poucos centenas.
 *
 * Chave: `WIX_METRICAS_API_KEY` (só com permissão de CMS) ou, sem ela, a
 * `WIX_API_KEY` do Portal, se tiver essa permissão. Sem nenhuma das duas,
 * ou se o Wix recusar, as Métricas voltam a usar o Firestore como antes.
 */

const API = 'https://www.wixapis.com/wix-data/v2';
const SITE_PADRAO = '5ffa01ac-42b4-48e6-aacc-31adb6fe3dac';
const TEMPO_MAXIMO_MS = 8_000;

export const COLECAO_WIX_DIA = 'PortalMetricasSiteDia';
export const COLECAO_WIX_IRMAO_MES = 'PortalMetricasIrmaoMes';
export const COLECAO_WIX_MES = 'PortalMetricasMes';
export const COLECAO_WIX_CONFIG = 'PortalMetricasConfig';
export const COLECOES_WIX_METRICAS = [
  COLECAO_WIX_DIA,
  COLECAO_WIX_IRMAO_MES,
  COLECAO_WIX_MES,
  COLECAO_WIX_CONFIG,
] as const;

export interface ConfigWixMetricas {
  apiKey: string;
  siteId: string;
}

/** Se o Wix recusou a chave (sem permissão de CMS), pausa as tentativas por 10 minutos. */
let pausadoAte = 0;
const PAUSA_SEM_PERMISSAO_MS = 10 * 60 * 1000;

export function lerConfigWixMetricas(
  env: Record<string, string | undefined> = process.env,
): ConfigWixMetricas | null {
  if (Date.now() < pausadoAte) return null;
  const apiKey = env.WIX_METRICAS_API_KEY?.trim() || env.WIX_API_KEY?.trim();
  if (!apiKey) return null;
  return { apiKey, siteId: env.WIX_SITE_ID?.trim() || SITE_PADRAO };
}

export class ErroWixMetricas extends Error {
  constructor(
    readonly status: number,
    readonly corpo: string,
  ) {
    super(`Wix Data respondeu ${status}`);
  }
}

export interface ModificacaoWix {
  fieldPath: string;
  action: 'SET_FIELD' | 'INCREMENT_FIELD';
  setFieldOptions?: { value: unknown };
  incrementFieldOptions?: { value: number };
}

export type DadosWix = Record<string, unknown>;

async function chamar<T>(
  cfg: ConfigWixMetricas,
  metodo: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  caminho: string,
  corpo?: object,
): Promise<T> {
  const resposta = await fetch(`${API}${caminho}`, {
    method: metodo,
    headers: {
      Authorization: cfg.apiKey,
      'wix-site-id': cfg.siteId,
      'Content-Type': 'application/json',
    },
    body: corpo ? JSON.stringify(corpo) : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(TEMPO_MAXIMO_MS),
  });
  if (!resposta.ok) {
    if (resposta.status === 401 || resposta.status === 403)
      pausadoAte = Date.now() + PAUSA_SEM_PERMISSAO_MS;
    throw new ErroWixMetricas(
      resposta.status,
      (await resposta.text().catch(() => '')).slice(0, 400),
    );
  }
  return (await resposta.json()) as T;
}

/** Cria o item vazio; se já existe (outra visita criou antes), segue sem erro. */
async function criarSeFaltar(
  cfg: ConfigWixMetricas,
  colecao: string,
  id: string,
  base: DadosWix,
): Promise<void> {
  try {
    await chamar(cfg, 'POST', '/items', {
      dataCollectionId: colecao,
      dataItem: { id, data: { ...base, _id: id } },
    });
  } catch (erro) {
    // Item duplicado: outra gravação chegou primeiro. Qualquer outro erro sobe.
    if (
      erro instanceof ErroWixMetricas &&
      (erro.status === 409 || /WDE0074|exist/i.test(erro.corpo))
    ) {
      return;
    }
    throw erro;
  }
}

/**
 * Aplica somas e trocas num item, criando-o antes se ainda não existe. As
 * somas são feitas pelo próprio Wix, então duas visitas ao mesmo tempo não
 * se perdem. Devolve o item já atualizado.
 */
export async function alterarItem(
  cfg: ConfigWixMetricas,
  colecao: string,
  id: string,
  base: DadosWix,
  modificacoes: ModificacaoWix[],
): Promise<DadosWix> {
  const corpo = {
    dataCollectionId: colecao,
    patch: { dataItemId: id, fieldModifications: modificacoes },
  };
  const caminho = `/items/${encodeURIComponent(id)}`;
  try {
    const r = await chamar<{ dataItem?: { data?: DadosWix } }>(cfg, 'PATCH', caminho, corpo);
    return r.dataItem?.data ?? {};
  } catch (erro) {
    if (!(erro instanceof ErroWixMetricas) || erro.status !== 404) throw erro;
  }
  await criarSeFaltar(cfg, colecao, id, base);
  const r = await chamar<{ dataItem?: { data?: DadosWix } }>(cfg, 'PATCH', caminho, corpo);
  return r.dataItem?.data ?? {};
}

export async function obterItem(
  cfg: ConfigWixMetricas,
  colecao: string,
  id: string,
): Promise<DadosWix | null> {
  try {
    const r = await chamar<{ dataItem?: { data?: DadosWix } }>(
      cfg,
      'GET',
      `/items/${encodeURIComponent(id)}?dataCollectionId=${encodeURIComponent(colecao)}`,
    );
    return r.dataItem?.data ?? null;
  } catch (erro) {
    if (erro instanceof ErroWixMetricas && erro.status === 404) return null;
    throw erro;
  }
}

/** Grava o item inteiro (cria ou substitui). */
export async function salvarItem(
  cfg: ConfigWixMetricas,
  colecao: string,
  id: string,
  dados: DadosWix,
): Promise<void> {
  await chamar(cfg, 'POST', '/items/save', {
    dataCollectionId: colecao,
    dataItem: { id, data: { ...dados, _id: id } },
  });
}

/** Busca itens por filtro (WQL), de 100 em 100, até `maximo`. */
export async function consultarItens(
  cfg: ConfigWixMetricas,
  colecao: string,
  filtro: Record<string, unknown>,
  maximo = 1000,
): Promise<DadosWix[]> {
  const itens: DadosWix[] = [];
  let offset = 0;
  while (itens.length < maximo) {
    const r = await chamar<{ dataItems?: Array<{ data?: DadosWix }> }>(
      cfg,
      'POST',
      '/items/query',
      {
        dataCollectionId: colecao,
        query: { filter: filtro, paging: { limit: 100, offset } },
      },
    );
    const pagina = (r.dataItems ?? []).map((i) => i.data ?? {});
    itens.push(...pagina);
    if (pagina.length < 100) break;
    offset += 100;
  }
  return itens.slice(0, maximo);
}

export async function contarItens(cfg: ConfigWixMetricas, colecao: string): Promise<number> {
  const r = await chamar<{ totalCount?: number }>(cfg, 'POST', '/items/count', {
    dataCollectionId: colecao,
  });
  return typeof r.totalCount === 'number' ? r.totalCount : 0;
}

/** Apaga itens pelo id, de 50 em 50. */
export async function removerItens(
  cfg: ConfigWixMetricas,
  colecao: string,
  ids: string[],
): Promise<number> {
  let total = 0;
  for (let i = 0; i < ids.length; i += 50) {
    const lote = ids.slice(i, i + 50);
    await chamar(cfg, 'POST', '/bulk/items/remove', {
      dataCollectionId: colecao,
      dataItemIds: lote,
    });
    total += lote.length;
  }
  return total;
}

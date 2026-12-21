import 'server-only';
import { Timestamp } from 'firebase-admin/firestore';
import { createServerContainer, getAdminFirestore } from '@vl6/infra';
import {
  COLECAO_ACESSOS,
  COLECAO_DIARIO,
  COLECAO_FALHAS_LOGIN,
  COLECAO_IRMAO_ACESSO,
  diaEHora,
  idDiario,
} from './colecoes';
import { idConfig, idDia, idIrmaoMes, mesDoDia, textoDaChave } from './lote';
import {
  COLECAO_WIX_CONFIG,
  COLECAO_WIX_DIA,
  COLECAO_WIX_IRMAO_MES,
  COLECAO_WIX_MES,
  COLECOES_WIX_METRICAS,
  consultarItens,
  contarItens,
  lerConfigWixMetricas,
  obterItem,
  type ConfigWixMetricas,
} from './wix-metricas';

import { blocoVazio, lerBloco, type Bloco } from './bloco';

export type { Bloco } from './bloco';

type Mapa = Record<string, number>;

export interface Dia {
  dia: string;
  semana: number;
  /** Público anônimo do Site. */
  site: Bloco;
  /** Irmão logado navegando no Site (desde 20/12/2026; antes contava em `site`). */
  siteIrmaos: Bloco;
  /** Uso do Portal pelos Irmãos, sem as telas da Gestão (desde 20/12/2026). */
  portal: Bloco;
  /** Telas da Gestão (/admin), trabalho da Administração. */
  gestao: Bloco;
}

function listaDeDias(dias: number): string[] {
  const lista: string[] = [];
  for (let i = dias - 1; i >= 0; i--) {
    lista.push(diaEHora(new Date(Date.now() - i * 86_400_000)).dia);
  }
  return lista;
}

function semanaDoDia(dia: string): number {
  return new Date(`${dia}T12:00:00`).getDay();
}

async function carregarDiasDoWix(
  cfg: ConfigWixMetricas,
  tenantId: string,
  lista: string[],
): Promise<Dia[]> {
  const itens = await consultarItens(cfg, COLECAO_WIX_DIA, {
    _id: { $in: lista.map((d) => idDia(tenantId, d)) },
  });
  const porDia = new Map(itens.map((i) => [String(i.dia ?? ''), i]));
  return lista.map((dia) => {
    const bloco = (porDia.get(dia)?.bloco ?? {}) as Record<string, unknown>;
    return {
      dia,
      semana: typeof bloco.semana === 'number' ? bloco.semana : semanaDoDia(dia),
      site: lerBloco(bloco.site),
      siteIrmaos: lerBloco(bloco.siteIrmaos),
      portal: lerBloco(bloco.portal),
      gestao: lerBloco(bloco.gestao),
    };
  });
}

/** Os últimos `dias` dias (hoje incluído), do mais antigo ao mais novo. */
export async function carregarDias(tenantId: string, dias: number): Promise<Dia[]> {
  return carregarDiasDaLista(tenantId, listaDeDias(dias));
}

/** Os dias pedidos (AAAA-MM-DD), na mesma ordem, vazios quando não há dado. */
export async function carregarDiasDaLista(tenantId: string, lista: string[]): Promise<Dia[]> {
  if (lista.length === 0) return [];
  const cfg = lerConfigWixMetricas();
  if (cfg) {
    try {
      return await carregarDiasDoWix(cfg, tenantId, lista);
    } catch {
      // Wix fora do ar ou sem permissão: mostra o que houver no Firestore.
    }
  }
  const db = getAdminFirestore();
  const refs = lista.map((d) => db.collection(COLECAO_DIARIO).doc(idDiario(tenantId, d)));
  const snaps = refs.length ? await db.getAll(...refs) : [];
  return snaps.map((snap, i) => {
    const data = snap.exists ? (snap.data() as Record<string, unknown>) : {};
    const dia = lista[i] ?? '';
    return {
      dia,
      semana: typeof data.semana === 'number' ? data.semana : semanaDoDia(dia),
      site: lerBloco(data.site),
      siteIrmaos: lerBloco(data.siteIrmaos),
      portal: lerBloco(data.portal),
      gestao: lerBloco(data.gestao),
    };
  });
}

function somarMapa(destino: Mapa, origem: Mapa) {
  for (const [k, v] of Object.entries(origem)) destino[k] = (destino[k] ?? 0) + v;
}

export function somarBlocos(blocos: Bloco[]): Bloco {
  const t = blocoVazio();
  for (const b of blocos) {
    t.total += b.total;
    t.visitas += b.visitas;
    t.visitantes += b.visitantes;
    somarMapa(t.paginas, b.paginas);
    somarMapa(t.horas, b.horas);
    somarMapa(t.tipos, b.tipos);
    somarMapa(t.sistemas, b.sistemas);
    somarMapa(t.navegadores, b.navegadores);
    somarMapa(t.origens, b.origens);
    somarMapa(t.irmaos, b.irmaos);
    somarMapa(t.contatos, b.contatos);
    somarMapa(t.entradas, b.entradas);
  }
  return t;
}

/**
 * Irmãos logados nos dias dados, em qualquer lugar: Portal, Site ou Gestão.
 * Desde 20/12/2026 cada um fica num bloco, então a conta junta os três.
 */
export function irmaosDosDias(dias: Dia[]): string[] {
  const todos = new Set<string>();
  for (const d of dias) {
    for (const b of [d.portal, d.siteIrmaos, d.gestao]) {
      for (const id of Object.keys(b.irmaos)) todos.add(id);
    }
  }
  return [...todos];
}

export function maiores(m: Mapa, n = 10): { chave: string; valor: number }[] {
  return Object.entries(m)
    .map(([chave, valor]) => ({ chave, valor }))
    .sort((a, b) => b.valor - a.valor)
    .slice(0, n);
}

export interface AcessoDoIrmao {
  userId: string;
  nome: string;
  email: string;
  ultimoAcesso: Date | null;
  ultimaTela: string | null;
  ultimoAparelho: string | null;
  total: number;
}

interface ResumoDoIrmao {
  ultimoAcesso: Date | null;
  ultimaTela: string | null;
  ultimoAparelho: string | null;
  total: number;
}

function lerData(v: unknown): Date | null {
  if (v instanceof Timestamp) return v.toDate();
  if (typeof v === 'string' && v) {
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

function lerResumo(a: Record<string, unknown> | undefined): ResumoDoIrmao | undefined {
  if (!a) return undefined;
  return {
    ultimoAcesso: lerData(a.ultimoAcesso),
    ultimaTela: typeof a.ultimaTela === 'string' ? a.ultimaTela : null,
    ultimoAparelho: typeof a.ultimoAparelho === 'string' ? a.ultimoAparelho : null,
    total: typeof a.total === 'number' ? a.total : 0,
  };
}

/** Resumo geral de cada Irmão: do Wix, ou do Firestore se o Wix não responder. */
async function carregarResumos(tenantId: string): Promise<Map<string, ResumoDoIrmao>> {
  const cfg = lerConfigWixMetricas();
  if (cfg) {
    try {
      const item = await obterItem(cfg, COLECAO_WIX_CONFIG, idConfig(tenantId, 'irmaos'));
      const valor = (item?.valor ?? {}) as Record<string, Record<string, unknown>>;
      return new Map(
        Object.entries(valor).flatMap(([k, v]) => {
          const r = lerResumo(v);
          return r ? [[textoDaChave(k), r] as const] : [];
        }),
      );
    } catch {
      // segue para o Firestore
    }
  }
  const snap = await getAdminFirestore()
    .collection(COLECAO_IRMAO_ACESSO)
    .where('tenantId', '==', tenantId)
    .get();
  return new Map(
    snap.docs.flatMap((d) => {
      const r = lerResumo(d.data() as Record<string, unknown>);
      return r ? [[d.id, r] as const] : [];
    }),
  );
}

/** Cada conta de Irmão, com o último acesso registrado (ou nenhum). */
export async function carregarAcessosDosIrmaos(tenantId: string): Promise<AcessoDoIrmao[]> {
  const container = createServerContainer();
  const [acessos, usuarios, membros] = await Promise.all([
    carregarResumos(tenantId),
    container.repositories.user.listByTenant(tenantId),
    container.repositories.member.search({ tenantId }, { limit: 600 }),
  ]);
  const nomes = new Map(membros.items.map((m) => [m.id, m.nomeCompleto]));
  return usuarios
    .filter((u) => u.statusConta === 'active')
    .map((u) => {
      const a = acessos.get(u.id);
      return {
        userId: u.id,
        nome: (u.memberId ? nomes.get(u.memberId) : null) ?? u.email,
        email: u.email,
        ultimoAcesso: a?.ultimoAcesso ?? u.ultimoLogin ?? null,
        ultimaTela: a?.ultimaTela ?? null,
        ultimoAparelho: a?.ultimoAparelho ?? null,
        total: a?.total ?? 0,
      };
    })
    .sort((x, y) => (y.ultimoAcesso?.getTime() ?? 0) - (x.ultimoAcesso?.getTime() ?? 0));
}

export interface AcessoDetalhado {
  caminho: string;
  onde: string;
  aparelho: string;
  quando: Date;
}

/** Meses (AAAA-MM) do atual para trás. */
export function mesesParaTras(quantos: number, agora = new Date()): string[] {
  const atual = mesDoDia(diaEHora(agora).dia);
  const [ano, mes] = atual.split('-').map(Number) as [number, number];
  return Array.from({ length: quantos }, (_, i) => {
    const d = new Date(Date.UTC(ano, mes - 1 - i, 1));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  });
}

async function carregarAcessosDoWix(
  cfg: ConfigWixMetricas,
  tenantId: string,
  userId: string,
  limite: number,
): Promise<AcessoDetalhado[]> {
  const ids = mesesParaTras(4).map((m) => idIrmaoMes(tenantId, userId, m));
  const itens = await consultarItens(cfg, COLECAO_WIX_IRMAO_MES, { _id: { $in: ids } });
  const lista: AcessoDetalhado[] = [];
  for (const item of itens) {
    const recentes = (item.recentes ?? {}) as Record<string, Record<string, unknown>>;
    for (const [em, r] of Object.entries(recentes)) {
      lista.push({
        caminho: String(r?.caminho ?? ''),
        onde: String(r?.onde ?? ''),
        aparelho: String(r?.aparelho ?? ''),
        quando: new Date(Number(em) || 0),
      });
    }
  }
  return lista.sort((a, b) => b.quando.getTime() - a.quando.getTime()).slice(0, limite);
}

/** Últimas páginas abertas por um Irmão. */
export async function carregarAcessosDe(
  tenantId: string,
  userId: string,
  limite = 60,
): Promise<AcessoDetalhado[]> {
  const cfg = lerConfigWixMetricas();
  if (cfg) {
    try {
      return await carregarAcessosDoWix(cfg, tenantId, userId, limite);
    } catch {
      // segue para o Firestore
    }
  }
  const snap = await getAdminFirestore()
    .collection(COLECAO_ACESSOS)
    .where('userId', '==', userId)
    .limit(400)
    .get();
  return snap.docs
    .map((d) => d.data() as Record<string, unknown>)
    .filter((d) => d.tenantId === tenantId)
    .map((d) => ({
      caminho: String(d.caminho ?? ''),
      onde: String(d.onde ?? ''),
      aparelho: `${String(d.tipo ?? '')} · ${String(d.sistema ?? '')} · ${String(d.navegador ?? '')}`,
      quando: d.timestamp instanceof Timestamp ? d.timestamp.toDate() : new Date(0),
    }))
    .sort((a, b) => b.quando.getTime() - a.quando.getTime())
    .slice(0, limite);
}

export interface FalhaDeLogin {
  email: string;
  motivo: string;
  ip: string;
  dispositivo: string | null;
  quando: Date;
}

export async function carregarFalhasDeLogin(dias: number): Promise<FalhaDeLogin[]> {
  const desde = Timestamp.fromDate(new Date(Date.now() - dias * 86_400_000));
  const snap = await getAdminFirestore()
    .collection(COLECAO_FALHAS_LOGIN)
    .where('timestamp', '>=', desde)
    .orderBy('timestamp', 'desc')
    .limit(300)
    .get();
  return snap.docs.map((doc) => {
    const d = doc.data() as Record<string, unknown>;
    return {
      email: String(d.email ?? ''),
      motivo: String(d.motivo ?? ''),
      ip: String(d.ip ?? ''),
      dispositivo: typeof d.dispositivo === 'string' ? d.dispositivo : null,
      quando: d.timestamp instanceof Timestamp ? d.timestamp.toDate() : new Date(0),
    };
  });
}

/** Explica em português o código de erro do login. */
export function motivoDaFalha(codigo: string): string {
  const mapa: Record<string, string> = {
    'auth/invalid-credential': 'E-mail ou senha errados',
    'auth/wrong-password': 'Senha errada',
    'auth/user-not-found': 'E-mail sem conta',
    'auth/invalid-email': 'E-mail digitado errado',
    'auth/too-many-requests': 'Muitas tentativas, bloqueio temporário',
    'auth/user-disabled': 'Conta desativada',
    'auth/network-request-failed': 'Sem internet no aparelho',
    'auth/invalid-verification-code': 'Código da 2ª etapa errado',
  };
  return mapa[codigo] ?? codigo;
}

export interface MesFechado {
  mes: string;
  site: Bloco;
  siteIrmaos: Bloco;
  portal: Bloco;
  gestao: Bloco;
  /** Irmãos que entraram no mês, com o total de páginas de cada um. */
  irmaos: Record<string, { total: number; ultimoAcesso: string | null }>;
  fechadoEm: string | null;
}

/** Os resumos permanentes de cada mês já fechado, do mais novo ao mais antigo. */
export async function carregarMesesFechados(tenantId: string): Promise<MesFechado[] | null> {
  const cfg = lerConfigWixMetricas();
  if (!cfg) return null;
  try {
    const itens = await consultarItens(cfg, COLECAO_WIX_MES, {
      _id: { $startsWith: `${tenantId}_` },
    });
    return itens
      .map((i) => {
        const irmaos: MesFechado['irmaos'] = {};
        for (const [k, v] of Object.entries(
          (i.irmaos ?? {}) as Record<string, Record<string, unknown>>,
        )) {
          irmaos[textoDaChave(k)] = {
            total: typeof v?.total === 'number' ? v.total : 0,
            ultimoAcesso: typeof v?.ultimoAcesso === 'string' ? v.ultimoAcesso : null,
          };
        }
        return {
          mes: String(i.mes ?? ''),
          site: lerBloco(i.site),
          siteIrmaos: lerBloco(i.siteIrmaos),
          portal: lerBloco(i.portal),
          gestao: lerBloco(i.gestao),
          irmaos,
          fechadoEm: typeof i.fechadoEm === 'string' ? i.fechadoEm : null,
        };
      })
      .sort((a, b) => b.mes.localeCompare(a.mes));
  } catch {
    return null;
  }
}

export interface UsoDoWix {
  porColecao: Record<string, number>;
  total: number;
}

/** Quantos itens as Métricas ocupam no CMS do Wix (o limite é do plano do site). */
export async function carregarUsoDoWix(): Promise<UsoDoWix | null> {
  const cfg = lerConfigWixMetricas();
  if (!cfg) return null;
  try {
    const contagens = await Promise.all(COLECOES_WIX_METRICAS.map((c) => contarItens(cfg, c)));
    const porColecao = Object.fromEntries(
      COLECOES_WIX_METRICAS.map((c, i) => [c, contagens[i] ?? 0]),
    );
    return { porColecao, total: contagens.reduce((s, n) => s + n, 0) };
  } catch {
    return null;
  }
}

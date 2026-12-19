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

export interface Dia {
  dia: string;
  semana: number;
  site: Bloco;
  portal: Bloco;
}

function blocoVazio(): Bloco {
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

function lerBloco(dado: unknown): Bloco {
  const b = blocoVazio();
  if (!dado || typeof dado !== 'object') return b;
  const o = dado as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === 'number' ? v : 0);
  const mapa = (v: unknown): Mapa => {
    const m: Mapa = {};
    if (v && typeof v === 'object') {
      for (const [k, n] of Object.entries(v as Record<string, unknown>)) m[k] = num(n);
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

/** Os últimos `dias` dias (hoje incluído), do mais antigo ao mais novo. */
export async function carregarDias(tenantId: string, dias: number): Promise<Dia[]> {
  const db = getAdminFirestore();
  const lista: string[] = [];
  for (let i = dias - 1; i >= 0; i--) {
    lista.push(diaEHora(new Date(Date.now() - i * 86_400_000)).dia);
  }
  const refs = lista.map((d) => db.collection(COLECAO_DIARIO).doc(idDiario(tenantId, d)));
  const snaps = refs.length ? await db.getAll(...refs) : [];
  return snaps.map((snap, i) => {
    const data = snap.exists ? (snap.data() as Record<string, unknown>) : {};
    const dia = lista[i] ?? '';
    return {
      dia,
      semana: typeof data.semana === 'number' ? data.semana : new Date(`${dia}T12:00:00`).getDay(),
      site: lerBloco(data.site),
      portal: lerBloco(data.portal),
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
  }
  return t;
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

/** Cada conta de Irmão, com o último acesso registrado (ou nenhum). */
export async function carregarAcessosDosIrmaos(tenantId: string): Promise<AcessoDoIrmao[]> {
  const db = getAdminFirestore();
  const container = createServerContainer();
  const [snap, usuarios, membros] = await Promise.all([
    db.collection(COLECAO_IRMAO_ACESSO).where('tenantId', '==', tenantId).get(),
    container.repositories.user.listByTenant(tenantId),
    container.repositories.member.search({ tenantId }, { limit: 600 }),
  ]);
  const nomes = new Map(membros.items.map((m) => [m.id, m.nomeCompleto]));
  const acessos = new Map(snap.docs.map((d) => [d.id, d.data() as Record<string, unknown>]));
  return usuarios
    .filter((u) => u.statusConta === 'active')
    .map((u) => {
      const a = acessos.get(u.id);
      const ts = a?.ultimoAcesso;
      return {
        userId: u.id,
        nome: (u.memberId ? nomes.get(u.memberId) : null) ?? u.email,
        email: u.email,
        ultimoAcesso: ts instanceof Timestamp ? ts.toDate() : (u.ultimoLogin ?? null),
        ultimaTela: typeof a?.ultimaTela === 'string' ? a.ultimaTela : null,
        ultimoAparelho: typeof a?.ultimoAparelho === 'string' ? a.ultimoAparelho : null,
        total: typeof a?.total === 'number' ? a.total : 0,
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

/** Últimas páginas abertas por um Irmão. */
export async function carregarAcessosDe(
  tenantId: string,
  userId: string,
  limite = 60,
): Promise<AcessoDetalhado[]> {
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

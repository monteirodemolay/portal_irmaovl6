import 'server-only';
import { Timestamp } from 'firebase-admin/firestore';
import { createServerContainer, getAdminFirestore } from '@vl6/infra';
import { COLECAO_FALHAS_LOGIN } from './colecoes';

export interface AvisosDeSeguranca {
  exclusoes24h: number;
  falhasLogin24h: number;
}

/** Limite a partir do qual as tentativas de login que falharam viram aviso. */
export const LIMITE_FALHAS_LOGIN_DIA = 10;

/**
 * O que merece aviso para a Administração: exclusões nas últimas 24 horas e
 * tentativas de login que falharam acima do normal. Barato: lê só o dia.
 */
export async function carregarAvisosDeSeguranca(tenantId: string): Promise<AvisosDeSeguranca> {
  const desde = new Date(Date.now() - 86_400_000);
  const container = createServerContainer();
  const [exclusoes, falhas] = await Promise.all([
    container.repositories.auditLog
      .search({ tenantId, acao: 'delete', desde }, { limit: 50 })
      .then((p) => p.items.length)
      .catch(() => 0),
    getAdminFirestore()
      .collection(COLECAO_FALHAS_LOGIN)
      .where('timestamp', '>=', Timestamp.fromDate(desde))
      .count()
      .get()
      .then((s) => s.data().count)
      .catch(() => 0),
  ]);
  return { exclusoes24h: exclusoes, falhasLogin24h: falhas };
}

export function totalDeAvisos(a: AvisosDeSeguranca): number {
  return a.exclusoes24h + (a.falhasLogin24h >= LIMITE_FALHAS_LOGIN_DIA ? a.falhasLogin24h : 0);
}

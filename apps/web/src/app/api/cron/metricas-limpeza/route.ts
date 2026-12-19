import { Timestamp } from 'firebase-admin/firestore';
import { NextResponse, type NextRequest } from 'next/server';
import { createServerContainer, getAdminFirestore } from '@vl6/infra';
import { requireCronSecret } from '@/lib/api/require-cron-secret';
import {
  COLECAO_ACESSOS,
  COLECAO_DIARIO,
  COLECAO_FALHAS_LOGIN,
  MESES_GUARDA_ACESSOS,
  MESES_GUARDA_AUDITORIA,
  diaEHora,
} from '@/modules/metricas/lib/colecoes';

export const runtime = 'nodejs';
export const maxDuration = 60;

function mesesAtras(meses: number): Date {
  const d = new Date();
  d.setMonth(d.getMonth() - meses);
  return d;
}

/** Apaga em lotes os documentos mais antigos que o corte, por um campo de data. */
async function apagarAntigos(colecao: string, campo: string, corte: unknown): Promise<number> {
  const db = getAdminFirestore();
  let total = 0;
  for (let rodada = 0; rodada < 5; rodada++) {
    const snap = await db.collection(colecao).where(campo, '<', corte).limit(400).get();
    if (snap.empty) break;
    const lote = db.batch();
    for (const doc of snap.docs) lote.delete(doc.ref);
    await lote.commit();
    total += snap.size;
    if (snap.size < 400) break;
  }
  return total;
}

/**
 * Prazos de guarda (Luís, 19/12/2026): acessos e falhas de login por 12
 * meses, Auditoria por 2 anos. Roda todo dia; cada rodada apaga em lotes.
 */
export async function GET(request: NextRequest) {
  const denied = requireCronSecret(request);
  if (denied) return denied;

  const corteAcessos = mesesAtras(MESES_GUARDA_ACESSOS);
  const corteAuditoria = mesesAtras(MESES_GUARDA_AUDITORIA);
  const resultado: Record<string, number> = {};

  resultado.acessos = await apagarAntigos(
    COLECAO_ACESSOS,
    'timestamp',
    Timestamp.fromDate(corteAcessos),
  );
  resultado.falhasLogin = await apagarAntigos(
    COLECAO_FALHAS_LOGIN,
    'timestamp',
    Timestamp.fromDate(corteAcessos),
  );
  resultado.resumosDiarios = await apagarAntigos(COLECAO_DIARIO, 'dia', diaEHora(corteAcessos).dia);

  const container = createServerContainer();
  const tenants = await getAdminFirestore().collection('tenants').select().get();
  let auditoria = 0;
  for (const t of tenants.docs) {
    auditoria +=
      (await container.repositories.auditLog.purgeBefore?.(t.id, corteAuditoria, 400)) ?? 0;
  }
  resultado.auditoria = auditoria;

  return NextResponse.json({ ok: true, apagados: resultado });
}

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
import { fecharEMLimpar, migrarDoFirestore } from '@/modules/metricas/lib/fechamento';
import { idConfig } from '@/modules/metricas/lib/lote';
import {
  COLECAO_WIX_CONFIG,
  alterarItem,
  lerConfigWixMetricas,
} from '@/modules/metricas/lib/wix-metricas';
import { avisarRelatorioDoMes, mesQueFechouHoje } from '@/modules/metricas/lib/aviso-mensal';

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

function mensagem(erro: unknown): string {
  return erro instanceof Error ? erro.message : String(erro);
}

/**
 * Prazos de guarda (Luís, 19/12/2026): acessos e falhas de login por 12
 * meses, Auditoria por 2 anos. Roda todo dia; cada rodada apaga em lotes.
 *
 * Métricas no Wix (20/12/2026): na mesma rodada, copia uma única vez o
 * histórico do Firestore, refaz o resumo permanente de cada mês que acabou e
 * apaga o detalhe com mais de 3 meses.
 *
 * Desde 21/12/2026: um erro numa parte não impede as outras, e o resultado de
 * cada rodada fica anotado no Wix (PortalMetricasConfig, item "estado", campo
 * ultimaLimpeza) e no registro da Vercel, para se saber o que aconteceu.
 */
export async function GET(request: NextRequest) {
  const denied = requireCronSecret(request);
  if (denied) return denied;

  const inicio = new Date();
  const corteAcessos = mesesAtras(MESES_GUARDA_ACESSOS);
  const corteAuditoria = mesesAtras(MESES_GUARDA_AUDITORIA);
  const resultado: Record<string, number | string> = {};

  try {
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
    resultado.resumosDiarios = await apagarAntigos(
      COLECAO_DIARIO,
      'dia',
      diaEHora(corteAcessos).dia,
    );
  } catch (erro) {
    resultado.erroFirestore = mensagem(erro);
  }

  const tenants = await getAdminFirestore().collection('tenants').select().get();
  try {
    const container = createServerContainer();
    let auditoria = 0;
    for (const t of tenants.docs) {
      auditoria +=
        (await container.repositories.auditLog.purgeBefore?.(t.id, corteAuditoria, 400)) ?? 0;
    }
    resultado.auditoria = auditoria;
  } catch (erro) {
    resultado.erroAuditoria = mensagem(erro);
  }

  const wix: Record<string, unknown> = {};
  const cfg = lerConfigWixMetricas();
  if (cfg) {
    for (const t of tenants.docs) {
      let doTenant: Record<string, unknown>;
      try {
        const migracao = await migrarDoFirestore(cfg, t.id);
        if (migracao.parcial) {
          // A cópia continua na próxima rodada; o fechamento espera ela acabar.
          doTenant = { migracao, fechamento: 'aguarda a cópia terminar' };
        } else {
          const fechamento = await fecharEMLimpar(cfg, t.id);
          // Dia 1: avisa a Administração que o relatório do mês anterior está pronto.
          const mes = mesQueFechouHoje();
          const avisados =
            mes && fechamento.mesesFechados.includes(mes)
              ? await avisarRelatorioDoMes(t.id, mes)
              : 0;
          doTenant = { migracao, fechamento, avisados };
        }
      } catch (erro) {
        doTenant = { erro: mensagem(erro) };
      }
      wix[t.id] = doTenant;
      try {
        await alterarItem(cfg, COLECAO_WIX_CONFIG, idConfig(t.id, 'estado'), { valor: {} }, [
          {
            fieldPath: 'valor.ultimaLimpeza',
            action: 'SET_FIELD',
            setFieldOptions: {
              value: {
                em: inicio.toISOString(),
                segundos: Math.round((Date.now() - inicio.getTime()) / 1000),
                resultado: JSON.stringify({ apagados: resultado, ...doTenant }).slice(0, 4000),
              },
            },
          },
        ]);
      } catch (erro) {
        wix[t.id] = { ...doTenant, erroAoAnotar: mensagem(erro) };
      }
    }
  }

  const resposta = { ok: true, apagados: resultado, wix: cfg ? wix : 'sem chave do Wix' };
  console.log('[metricas-limpeza]', JSON.stringify(resposta));
  return NextResponse.json(resposta);
}

import 'server-only';
import * as Sentry from '@sentry/nextjs';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { getAdminFirestore } from '@vl6/infra';
import {
  COLECAO_ACESSOS,
  COLECAO_DIARIO,
  COLECAO_IRMAO_ACESSO,
  diaEHora,
  idDiario,
} from './colecoes';
export { nomeDaMarca } from './canais';
import { aparar, idConfig, montarGravacoes, paginasValidas, type LoteDeAcesso } from './lote';
import {
  COLECAO_WIX_CONFIG,
  COLECAO_WIX_DIA,
  COLECAO_WIX_IRMAO_MES,
  ErroWixMetricas,
  alterarItem,
  lerConfigWixMetricas,
  salvarItem,
  type ConfigWixMetricas,
} from './wix-metricas';

/** Agrupa a origem em nomes que todo mundo entende. */
export function nomeDaOrigem(origem: string | null): string {
  if (!origem) return 'Direto';
  const o = origem.toLowerCase();
  if (o.includes('google')) return 'Google';
  if (o.includes('instagram')) return 'Instagram';
  if (o.includes('facebook') || o.includes('fb.')) return 'Facebook';
  if (o.includes('whatsapp') || o.includes('wa.me')) return 'WhatsApp';
  if (o.includes('bing')) return 'Bing';
  if (o.includes('youtube')) return 'YouTube';
  if (o.includes('vl6.com.br')) return 'Entre Site e Portal';
  return 'Outros sites';
}

async function gravarNoWix(cfg: ConfigWixMetricas, lote: LoteDeAcesso, agora: Date): Promise<void> {
  const g = montarGravacoes(lote, agora);
  const tarefas: Promise<unknown>[] = g.dias.map((d) =>
    alterarItem(
      cfg,
      COLECAO_WIX_DIA,
      d.id,
      { dia: d.dia, bloco: { semana: d.semana } },
      d.modificacoes,
    ),
  );
  if (g.irmao) {
    tarefas.push(
      alterarItem(
        cfg,
        COLECAO_WIX_CONFIG,
        idConfig(lote.tenantId, 'irmaos'),
        { valor: {} },
        g.irmao.geral,
      ),
    );
    for (const m of g.irmao.meses) {
      tarefas.push(
        alterarItem(
          cfg,
          COLECAO_WIX_IRMAO_MES,
          m.id,
          { total: 0, contagens: {}, recentes: {} },
          m.modificacoes,
        ).then(async (item) => {
          const aparado = aparar(item.recentes);
          if (aparado)
            await salvarItem(cfg, COLECAO_WIX_IRMAO_MES, m.id, { ...item, recentes: aparado });
        }),
      );
    }
  }
  await Promise.all(tarefas);
}

/** Reserva: o mesmo lote no Firestore, como antes, em uma escrita por documento. */
async function gravarNoFirestore(lote: LoteDeAcesso, agora: Date): Promise<void> {
  const paginas = paginasValidas(lote, agora);
  const contatos = Object.entries(lote.contatos ?? {}).filter(([, n]) => n > 0);
  if (paginas.length === 0 && contatos.length === 0) return;
  const db = getAdminFirestore();
  const lotes = db.batch();
  const porDia = new Map<string, { semana: number; bloco: Record<string, unknown> }>();
  const inc = (n: number) => FieldValue.increment(n);
  const somar = (alvo: Record<string, number>, chave: string) => {
    alvo[chave] = (alvo[chave] ?? 0) + 1;
  };
  const contagens = new Map<
    string,
    { semana: number; total: number; mapas: Record<string, Record<string, number>> }
  >();
  let primeira = true;
  const extras = new Map<string, Record<string, number>>();
  for (const p of paginas) {
    const { dia, hora, semana } = diaEHora(p.quando);
    const c = contagens.get(dia) ?? {
      semana,
      total: 0,
      mapas: {
        paginas: {},
        horas: {},
        tipos: {},
        sistemas: {},
        navegadores: {},
        origens: {},
        irmaos: {},
        entradas: {},
      },
    };
    c.total += 1;
    somar(c.mapas.paginas!, p.caminho);
    somar(c.mapas.horas!, String(hora));
    somar(c.mapas.tipos!, lote.aparelho.tipo);
    somar(c.mapas.sistemas!, lote.aparelho.sistema);
    somar(c.mapas.navegadores!, lote.aparelho.navegador);
    if (lote.userId) somar(c.mapas.irmaos!, lote.userId);
    if (primeira) {
      const e: Record<string, number> = {};
      if (lote.novaVisita) {
        e.visitas = 1;
        somar(c.mapas.origens!, lote.origem ?? 'Direto');
        somar(c.mapas.entradas!, p.caminho);
      }
      if (lote.novoVisitanteHoje) e.visitantes = 1;
      extras.set(dia, e);
      primeira = false;
    }
    contagens.set(dia, c);
  }
  if (contatos.length > 0) {
    const { dia, semana } = diaEHora(agora);
    const c = contagens.get(dia) ?? { semana, total: 0, mapas: {} };
    c.mapas.contatos = Object.fromEntries(contatos);
    contagens.set(dia, c);
  }
  for (const [dia, c] of contagens) {
    const bloco: Record<string, unknown> = c.total ? { total: inc(c.total) } : {};
    for (const [nome, mapa] of Object.entries(c.mapas)) {
      if (Object.keys(mapa).length === 0) continue;
      bloco[nome] = Object.fromEntries(Object.entries(mapa).map(([k, v]) => [k, inc(v)]));
    }
    for (const [k, v] of Object.entries(extras.get(dia) ?? {})) bloco[k] = inc(v);
    porDia.set(dia, { semana: c.semana, bloco });
  }
  for (const [dia, { semana, bloco }] of porDia) {
    lotes.set(
      db.collection(COLECAO_DIARIO).doc(idDiario(lote.tenantId, dia)),
      {
        tenantId: lote.tenantId,
        dia,
        semana,
        atualizadoEm: Timestamp.fromDate(agora),
        [lote.onde]: bloco,
      },
      { merge: true },
    );
  }
  if (lote.userId && paginas.length > 0) {
    const aparelho = `${lote.aparelho.tipo} · ${lote.aparelho.sistema} · ${lote.aparelho.navegador}`;
    for (const p of paginas) {
      lotes.create(db.collection(COLECAO_ACESSOS).doc(), {
        tenantId: lote.tenantId,
        userId: lote.userId,
        onde: lote.onde,
        caminho: p.caminho,
        tipo: lote.aparelho.tipo,
        sistema: lote.aparelho.sistema,
        navegador: lote.aparelho.navegador,
        timestamp: Timestamp.fromDate(p.quando),
      });
    }
    const ultima = paginas[paginas.length - 1]!;
    lotes.set(
      db.collection(COLECAO_IRMAO_ACESSO).doc(lote.userId),
      {
        tenantId: lote.tenantId,
        userId: lote.userId,
        ultimoAcesso: Timestamp.fromDate(ultima.quando),
        ultimaTela: ultima.caminho,
        ultimoAparelho: aparelho,
        total: inc(paginas.length),
      },
      { merge: true },
    );
  }
  await lotes.commit();
}

/**
 * Grava um lote de acessos. Com o Wix configurado, vai para o CMS do Wix
 * (sem gastar cota do Firestore); se o Wix falhar, cai no Firestore para
 * nada se perder. Visitante do Site não é identificado.
 */
export async function registrarLote(lote: LoteDeAcesso): Promise<void> {
  if (lote.aparelho.tipo === 'Robô') return;
  const agora = new Date();
  const cfg = lerConfigWixMetricas();
  if (cfg) {
    try {
      await gravarNoWix(cfg, lote, agora);
      return;
    } catch (erro) {
      // Chave sem permissão de CMS é esperada até a liberação no Wix: não vira alerta.
      const semPermissao =
        erro instanceof ErroWixMetricas && (erro.status === 401 || erro.status === 403);
      if (!semPermissao) {
        Sentry.captureException(erro, { tags: { area: 'metricas-wix' }, level: 'warning' });
      }
    }
  }
  await gravarNoFirestore(lote, agora);
}

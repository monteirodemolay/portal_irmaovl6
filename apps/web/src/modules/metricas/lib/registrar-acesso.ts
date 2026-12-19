import 'server-only';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { getAdminFirestore } from '@vl6/infra';
import { lerAparelho } from '@/lib/audit/descrever-aparelho';
import {
  COLECAO_ACESSOS,
  COLECAO_DIARIO,
  COLECAO_IRMAO_ACESSO,
  diaEHora,
  idDiario,
  normalizarCaminho,
} from './colecoes';

export interface DadosDoAcesso {
  tenantId: string;
  /** `site` = www.vl6.com.br; `portal` = portal.vl6.com.br. */
  onde: 'site' | 'portal';
  caminho: string;
  userId: string | null;
  userAgent: string | null;
  /** Primeira página desta visita (aba aberta agora). */
  novaVisita: boolean;
  /** Primeira visita do aparelho hoje (contado no próprio aparelho, sem identificador). */
  novoVisitanteHoje: boolean;
  /** Domínio de onde a pessoa veio (Google, Instagram...), só na primeira página. */
  origem: string | null;
}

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

/**
 * Grava um acesso. Custo por página: uma escrita no resumo do dia e, para
 * Irmão logado no Portal, mais duas (o registro detalhado e o último
 * acesso dele). Nenhuma leitura. Visitante do Site não é identificado.
 */
export async function registrarAcesso(d: DadosDoAcesso): Promise<void> {
  const aparelho = lerAparelho(d.userAgent);
  if (aparelho.tipo === 'Robô') return;

  const db = getAdminFirestore();
  const agora = new Date();
  const { dia, hora, semana } = diaEHora(agora);
  const caminho = normalizarCaminho(d.caminho);
  const inc = FieldValue.increment(1);

  const bloco: Record<string, unknown> = {
    total: inc,
    paginas: { [caminho]: inc },
    horas: { [String(hora)]: inc },
    tipos: { [aparelho.tipo]: inc },
    sistemas: { [aparelho.sistema]: inc },
    navegadores: { [aparelho.navegador]: inc },
  };
  if (d.novaVisita) {
    bloco.visitas = inc;
    bloco.origens = { [nomeDaOrigem(d.origem)]: inc };
  }
  if (d.novoVisitanteHoje) bloco.visitantes = inc;
  if (d.userId) bloco.irmaos = { [d.userId]: inc };

  const escritas: Promise<unknown>[] = [
    db
      .collection(COLECAO_DIARIO)
      .doc(idDiario(d.tenantId, dia))
      .set(
        { tenantId: d.tenantId, dia, semana, atualizadoEm: Timestamp.fromDate(agora), [d.onde]: bloco },
        { merge: true },
      ),
  ];

  if (d.userId) {
    escritas.push(
      db.collection(COLECAO_ACESSOS).add({
        tenantId: d.tenantId,
        userId: d.userId,
        onde: d.onde,
        caminho,
        tipo: aparelho.tipo,
        sistema: aparelho.sistema,
        navegador: aparelho.navegador,
        timestamp: Timestamp.fromDate(agora),
      }),
      db
        .collection(COLECAO_IRMAO_ACESSO)
        .doc(d.userId)
        .set(
          {
            tenantId: d.tenantId,
            userId: d.userId,
            ultimoAcesso: Timestamp.fromDate(agora),
            ultimaTela: caminho,
            ultimoAparelho: `${aparelho.tipo} · ${aparelho.sistema} · ${aparelho.navegador}`,
            total: inc,
          },
          { merge: true },
        ),
    );
  }
  await Promise.all(escritas);
}

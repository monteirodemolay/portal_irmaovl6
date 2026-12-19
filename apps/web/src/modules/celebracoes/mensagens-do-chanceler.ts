import 'server-only';
import { getAdminFirestore } from '@vl6/infra';
import { ASSINATURAS_PUBLICAS } from './assinaturas';

/**
 * Mensagem exclusiva que o Chanceler (ou Venerável, Secretário,
 * Administrador) escreve para o dia de um Irmão ou familiar. Substitui o
 * texto sorteado do banco. Coleção só do servidor (regras negam o cliente).
 */
const COLECAO = 'celebracaoMensagensV1';

export const ASSINATURAS = ASSINATURAS_PUBLICAS;
export type Assinatura = (typeof ASSINATURAS)[number];

export interface MensagemChanceler {
  texto: string;
  assinatura: Assinatura;
}

function docId(tenantId: string, chave: string, ano: number): string {
  return `${tenantId}__${chave}__${ano}`;
}

export async function lerMensagensDoAno(
  tenantId: string,
  itens: Array<{ chave: string; ano: number }>,
): Promise<Map<string, MensagemChanceler>> {
  const mapa = new Map<string, MensagemChanceler>();
  if (itens.length === 0) return mapa;
  const db = getAdminFirestore();
  const refs = itens.map((i) => db.collection(COLECAO).doc(docId(tenantId, i.chave, i.ano)));
  const snaps = await db.getAll(...refs);
  snaps.forEach((snap, indice) => {
    const dados = snap.data();
    if (snap.exists && dados && typeof dados.texto === 'string' && dados.texto.trim()) {
      const item = itens[indice]!;
      mapa.set(`${item.chave}__${item.ano}`, {
        texto: dados.texto,
        assinatura: (ASSINATURAS as readonly string[]).includes(dados.assinatura)
          ? (dados.assinatura as Assinatura)
          : ASSINATURAS[0],
      });
    }
  });
  return mapa;
}

export async function gravarMensagem(
  tenantId: string,
  chave: string,
  ano: number,
  mensagem: MensagemChanceler | null,
  autorUid: string,
): Promise<void> {
  const ref = getAdminFirestore()
    .collection(COLECAO)
    .doc(docId(tenantId, chave, ano));
  if (!mensagem) {
    await ref.delete();
    return;
  }
  await ref.set({
    tenantId,
    chave,
    ano,
    texto: mensagem.texto,
    assinatura: mensagem.assinatura,
    atualizadoPor: autorUid,
    atualizadoEm: new Date().toISOString(),
  });
}

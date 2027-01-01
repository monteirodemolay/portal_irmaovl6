import 'server-only';
import { Timestamp } from 'firebase-admin/firestore';
import { logger } from '@vl6/shared';
import JSZip from 'jszip';
import {
  getAdminFirestore,
  putBackupBlob,
  readWixMediaConfig,
  WixMediaStorageAdapter,
} from '@vl6/infra';
import { COLECOES_DO_BACKUP } from './colecoes-do-backup';
import { conferirCopia } from './conferir-copia';
import {
  nomeDoArquivo,
  planejarBackup,
  type PlanoDeColecao,
  type TipoDeBackup,
} from './plano-backup';

export interface OpcoesDoBackup {
  /** Copia o banco inteiro em qualquer dia, não só aos domingos. */
  completo: boolean;
  /** Baixa a cópia guardada e compara com a enviada; falha se não for igual. */
  conferir?: boolean;
  /** Quem pediu, para o registro do servidor. */
  origem: string;
}

export interface BackupFeito {
  dia: string;
  tipo: TipoDeBackup;
  /** A cópia guardada foi baixada e comparada com a enviada. */
  conferida: boolean;
  colecoes: Record<string, number>;
}

/** Quantas coleções são lidas ao mesmo tempo. */
const LEITURAS_JUNTAS = 6;

/** Converte `Timestamp` do Firestore (não serializável por JSON.stringify) em ISO string, recursivamente. */
function toJsonSafe(value: unknown): unknown {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (Array.isArray(value)) return value.map(toJsonSafe);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, toJsonSafe(v)]),
    );
  }
  return value;
}

/**
 * Lê uma coleção segundo o plano: inteira, ou só os documentos alterados
 * desde a data do plano. Se a consulta por data falhar, lê a coleção
 * inteira, para o backup nunca sair com buraco.
 */
async function lerColecao(
  db: ReturnType<typeof getAdminFirestore>,
  plano: PlanoDeColecao,
  origem: string,
): Promise<{ docs: object[]; inteira: boolean }> {
  const ref = db.collection(plano.colecao);
  if (plano.desde) {
    try {
      const snap = await ref.where(plano.campo, '>=', Timestamp.fromDate(plano.desde)).get();
      return {
        docs: snap.docs.map((doc) => ({ id: doc.id, ...(toJsonSafe(doc.data()) as object) })),
        inteira: false,
      };
    } catch (error) {
      logger.warn('dailyBackup: consulta por data falhou, lendo a coleção inteira', {
        route: origem,
        colecao: plano.colecao,
        erro: error instanceof Error ? error.message : String(error),
      });
    }
  }
  const snap = await ref.get();
  return {
    docs: snap.docs.map((doc) => ({ id: doc.id, ...(toJsonSafe(doc.data()) as object) })),
    inteira: true,
  };
}

/**
 * Backup diário do Firestore para o Wix Media como ZIP privado (com
 * `WIX_API_KEY`) ou, sem ela, para o Vercel Blob. Substitui a Cloud
 * Function `dailyBackup` (Managed Export, que exige plano Blaze).
 *
 * Desde 20/12/2026, para caber na cota grátis do Firestore (ver
 * `plano-backup.ts`): aos domingos sai a cópia completa
 * (`backup-portal-AAAA-MM-DD.zip`) e nos outros dias só o que mudou nas
 * últimas 26 horas (`backup-portal-AAAA-MM-DD-alteracoes.zip`).
 * Auditoria e notificações entram só com os últimos 7 dias. Para
 * restaurar um dia qualquer: o ZIP completo do domingo anterior e, por
 * cima, os de alterações em ordem. Exclusões só aparecem no domingo
 * seguinte. `?completo=1` (com o segredo do cron) força a cópia completa.
 * O que entra e o que fica fora, com o motivo: `colecoes-do-backup.ts`.
 * Cada ZIP leva `_manifesto.json` com o tipo e o corte de data.
 *
 * Usa `putBackupBlob` (não `VercelBlobStorageAdapter`, que fixa
 * `addRandomSuffix: false` para paths públicos estáveis, o oposto do que
 * backup precisa). A resposta desta rota nunca expõe a URL do blob, só a
 * contagem por coleção. Nenhum backup antigo é apagado aqui.
 * Usado pelo cron e pela Conferência dos dados, antes de uma união.
 */
export async function executarBackup(opcoes: OpcoesDoBackup): Promise<BackupFeito> {
  const db = getAdminFirestore();
  const agora = new Date();
  const today = agora.toISOString().slice(0, 10);
  const plano = planejarBackup(COLECOES_DO_BACKUP, agora, opcoes.completo);
  const resultado: Record<string, number> = {};
  const lidasInteiras: string[] = [];
  let conferida = false;

  const wixConfig = readWixMediaConfig();
  const zip = wixConfig ? new JSZip() : null;
  const pasta = plano.tipo === 'completo' ? `backups/${today}` : `backups/${today}-alteracoes`;

  for (let i = 0; i < plano.colecoes.length; i += LEITURAS_JUNTAS) {
    await Promise.all(
      plano.colecoes.slice(i, i + LEITURAS_JUNTAS).map(async (item) => {
        const { docs, inteira } = await lerColecao(db, item, opcoes.origem);
        if (inteira && item.desde) lidasInteiras.push(item.colecao);

        if (zip) {
          zip.file(`${item.colecao}.json`, JSON.stringify(docs));
        } else {
          await putBackupBlob(`${pasta}/${item.colecao}.json`, JSON.stringify(docs));
        }
        resultado[item.colecao] = docs.length;
      }),
    );
  }

  const manifesto = JSON.stringify({
    tipo: plano.tipo,
    geradoEm: agora.toISOString(),
    colecoes: plano.colecoes.map((item) => ({
      colecao: item.colecao,
      campo: item.campo,
      desde: lidasInteiras.includes(item.colecao) ? null : (item.desde?.toISOString() ?? null),
      documentos: resultado[item.colecao] ?? 0,
    })),
  });

  if (zip && wixConfig) {
    zip.file('_manifesto.json', manifesto);
    // Um ZIP por dia, PRIVADO no Wix Media (link público responde 403), na
    // pasta "Portal do Irmão - Restrito / Backups". Só o servidor baixa,
    // com link temporário (`getDownloadUrl`). docs/architecture/27.
    const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
    const wix = new WixMediaStorageAdapter(wixConfig);
    const enviado = await wix.upload(
      {
        path: nomeDoArquivo(plano.tipo, today),
        buffer,
        contentType: 'application/zip',
        destino: { tipo: 'restrito', categoria: 'Backups' },
      },
      { privado: true },
    );
    if (opcoes.conferir) {
      await conferirCopia(buffer, () => wix.getDownloadUrl(enviado.storageKey!));
      conferida = true;
    }
  } else {
    await putBackupBlob(`${pasta}/_manifesto.json`, manifesto);
  }

  const lidos = Object.values(resultado).reduce((total, n) => total + n, 0);
  logger.info('dailyBackup: concluído', {
    route: opcoes.origem,
    tipo: plano.tipo,
    colecoes: COLECOES_DO_BACKUP.length,
    documentos: lidos,
  });
  return { dia: today, tipo: plano.tipo, conferida, colecoes: resultado };
}

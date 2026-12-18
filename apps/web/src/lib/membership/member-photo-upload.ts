import { randomUUID } from 'node:crypto';
import { createMediaStorage, getAdminFirestore, wixFileIdFromStaticUrl } from '@vl6/infra';
import { buildWixMediaFolderPath } from '@vl6/shared';

/**
 * Compartilhado entre o cadastro administrativo (`member-actions.ts`) e o
 * autoatendimento (`self-profile-actions.ts`) — mesma validação e mesmo
 * caminho de upload para a foto do Irmão, qualquer que seja quem a envia.
 *
 * Regra da foto de perfil (Luís, 17/12/2026): no Wix Media ela vive em
 * `Fotos de perfil/<nome do Irmão>`, só a vigente. Ao trocar, a nova sobe
 * para a pasta do Irmão e, depois que o cadastro já aponta para ela, a
 * anterior vai para a lixeira do Wix (`apagarFotoPerfilAnterior`).
 * Foto do Acervo histórico nunca é tocada: só se apaga o arquivo que era
 * o `fotoUrl` de perfil imediatamente anterior, nunca arquivo de evento,
 * galeria ou Acervo.
 */
export const ALLOWED_PHOTO_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};
export const MAX_PHOTO_SIZE_BYTES = 5 * 1024 * 1024;

export function validatePhotoFile(file: File): string | null {
  if (!(file.type in ALLOWED_PHOTO_TYPES)) {
    return 'Foto inválida: use JPG, PNG ou WEBP.';
  }
  if (file.size > MAX_PHOTO_SIZE_BYTES) {
    return 'Foto muito grande: o limite é 5 MB.';
  }
  return null;
}

export async function uploadMemberPhoto(
  file: File,
  tenantId: string,
  memberId: string,
  nomeCompleto?: string | null,
): Promise<string> {
  const buffer = Buffer.from(await file.arrayBuffer());
  const ext = ALLOWED_PHOTO_TYPES[file.type] ?? 'jpg';
  const storage = createMediaStorage();
  const upload = await storage.upload({
    // O `path` segue valendo para o Vercel Blob (reserva sem WIX_API_KEY);
    // no Wix quem manda é o `destino`: Fotos de perfil/<nome do Irmão>.
    path: `tenants/${tenantId}/members/${memberId}/foto-${randomUUID()}.${ext}`,
    buffer,
    contentType: file.type,
    destino: { tipo: 'perfil', nomeIrmao: nomeCompleto?.trim() || memberId },
  });
  return upload.url;
}

export interface ContextoFotoAnterior {
  /** Irmão dono da foto: a conferência ignora o próprio cadastro. */
  memberId: string;
  /** Nome usado na pasta `Fotos de perfil/<nome>` no momento do envio. */
  nomeIrmao: string | null | undefined;
  /** Substituível em teste; por padrão consulta o Firestore. */
  emUso?: (fileId: string, url: string, memberId: string) => Promise<boolean>;
  /** Substituível em teste; por padrão usa o armazenamento do Portal. */
  storage?: Pick<ReturnType<typeof createMediaStorage>, 'wixFileIsInFolder' | 'delete'>;
}

/**
 * Vínculos conhecidos de um arquivo do Wix fora do próprio cadastro:
 * outro Irmão, familiar (Família e legado) ou item do Acervo. Qualquer
 * erro conta como "em uso", para nunca apagar na dúvida.
 */
export async function fotoEmUsoEmOutroRegistro(
  fileId: string,
  url: string,
  memberId: string,
): Promise<boolean> {
  try {
    const db = getAdminFirestore();
    const [membros, familiares, acervo] = await Promise.all([
      db.collection('members').where('fotoUrl', '==', url).limit(2).get(),
      db.collection('familyPersons').where('fotoUrl', '==', url).limit(1).get(),
      db.collection('mediaAssets').where('storageKey', '==', `wix:${fileId}`).limit(1).get(),
    ]);
    const outroMembro = membros.docs.some((doc) => doc.id !== memberId);
    return outroMembro || !familiares.empty || !acervo.empty;
  } catch {
    return true;
  }
}

/**
 * Apaga só a foto de perfil anterior, depois da troca já gravada no
 * cadastro. Melhor esforço: nunca falha a troca. Só manda para a lixeira
 * (recuperável, nunca exclusão permanente) quando TODAS as condições valem:
 *
 * 1. a anterior é arquivo do Wix Media e é diferente da nova;
 * 2. o arquivo está exatamente na pasta `Fotos de perfil/<nome do Irmão>`
 *    (foto de ex-Venerável em Institucional, Acervo ou evento fica);
 * 3. nenhum outro Irmão, familiar ou item do Acervo usa o mesmo arquivo.
 *
 * Em qualquer dúvida ou falha de consulta, não apaga: a foto antiga fica
 * órfã na pasta do Irmão para limpeza manual posterior.
 */
export async function apagarFotoPerfilAnterior(
  fotoAnteriorUrl: string | null | undefined,
  fotoNovaUrl: string | null | undefined,
  contexto: ContextoFotoAnterior,
): Promise<'apagada' | 'mantida'> {
  const anterior = fotoAnteriorUrl?.trim();
  if (!anterior || anterior === fotoNovaUrl) return 'mantida';
  const fileId = wixFileIdFromStaticUrl(anterior);
  if (!fileId) return 'mantida';
  const novoFileId = fotoNovaUrl ? wixFileIdFromStaticUrl(fotoNovaUrl) : null;
  if (novoFileId && novoFileId === fileId) return 'mantida';
  const nome = contexto.nomeIrmao?.trim();
  if (!nome) return 'mantida';
  try {
    const storage = contexto.storage ?? createMediaStorage();
    const pasta = buildWixMediaFolderPath({ tipo: 'perfil', nomeIrmao: nome });
    if (!(await storage.wixFileIsInFolder(fileId, pasta))) return 'mantida';
    const emUso = contexto.emUso ?? fotoEmUsoEmOutroRegistro;
    if (await emUso(fileId, anterior, contexto.memberId)) return 'mantida';
    await storage.delete(`wix:${fileId}`);
    return 'apagada';
  } catch {
    return 'mantida';
  }
}

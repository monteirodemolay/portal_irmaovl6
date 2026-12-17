import { randomUUID } from 'node:crypto';
import { createMediaStorage, wixFileIdFromStaticUrl } from '@vl6/infra';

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

/**
 * Apaga só a foto de perfil anterior, depois da troca já gravada no
 * cadastro. Melhor esforço: nunca falha a troca. Não apaga se a anterior
 * não for arquivo do Wix Media (ex.: Blob antigo ou URL externa), se for
 * a mesma da nova, ou se o Wix não estiver configurado. A exclusão do
 * adapter manda para a lixeira do Wix, recuperável, sem exclusão
 * permanente. Quem chama passa apenas o `fotoUrl` anterior do cadastro,
 * portanto foto de Acervo/evento, que vive em outro registro, não entra.
 */
export async function apagarFotoPerfilAnterior(
  fotoAnteriorUrl: string | null | undefined,
  fotoNovaUrl: string | null | undefined,
): Promise<void> {
  const anterior = fotoAnteriorUrl?.trim();
  if (!anterior || anterior === fotoNovaUrl) return;
  const fileId = wixFileIdFromStaticUrl(anterior);
  if (!fileId) return;
  const novoFileId = fotoNovaUrl ? wixFileIdFromStaticUrl(fotoNovaUrl) : null;
  if (novoFileId && novoFileId === fileId) return;
  try {
    await createMediaStorage().delete(`wix:${fileId}`);
  } catch {
    // Lixeira indisponível não desfaz a troca já gravada; a foto antiga
    // fica órfã na pasta do Irmão para limpeza manual posterior.
  }
}

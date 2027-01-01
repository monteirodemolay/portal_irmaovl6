import 'server-only';
import { randomUUID } from 'node:crypto';
import { createMediaStorage } from '@vl6/infra';

/**
 * Arquivos do VL6 Business vão para o Wix Media pela integração do Portal.
 * Vitrine (logo, portfólio, catálogo) na pasta Institucional "VL6 Business";
 * currículo anexado em "Portal do Irmão - Restrito", pasta "Currículos".
 */
const IMAGENS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/svg+xml': 'svg',
  'image/gif': 'gif',
};
const DOCUMENTOS: Record<string, string> = {
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
};
const MB = 1024 * 1024;

export function arquivoEnviado(valor: FormDataEntryValue | null): File | null {
  return valor instanceof File && valor.size > 0 ? valor : null;
}

export function validarImagem(file: File): string | null {
  if (!(file.type in IMAGENS)) return 'Imagem inválida: use JPG, PNG, WEBP, SVG ou GIF.';
  if (file.size > 8 * MB) return 'Imagem muito grande: o limite é 8 MB.';
  return null;
}

export function validarPdf(file: File): string | null {
  if (file.type !== 'application/pdf') return 'Envie o catálogo em PDF.';
  if (file.size > 20 * MB) return 'PDF muito grande: o limite é 20 MB.';
  return null;
}

export function validarCurriculo(file: File): string | null {
  if (!(file.type in DOCUMENTOS)) return 'Envie o currículo em PDF ou Word.';
  if (file.size > 10 * MB) return 'Arquivo muito grande: o limite é 10 MB.';
  return null;
}

async function enviar(path: string, file: File): Promise<string> {
  const storage = createMediaStorage();
  const upload = await storage.upload({
    path,
    buffer: Buffer.from(await file.arrayBuffer()),
    contentType: file.type,
  });
  return upload.url;
}

export function enviarArquivoPagina(
  tenantId: string,
  pageId: string,
  tipo: 'logo' | 'portfolio' | 'catalogo',
  file: File,
): Promise<string> {
  const ext = IMAGENS[file.type] ?? (file.type === 'application/pdf' ? 'pdf' : 'bin');
  return enviar(`tenants/${tenantId}/business/${pageId}/${tipo}-${randomUUID()}.${ext}`, file);
}

/** Brasão da entidade paramaçônica: imagem aberta, aparece no Site. */
export function enviarBrasaoDaEntidade(
  tenantId: string,
  entityId: string,
  file: File,
): Promise<string> {
  const ext = IMAGENS[file.type] ?? 'bin';
  return enviar(`tenants/${tenantId}/paramaconicas/${entityId}/brasao-${randomUUID()}.${ext}`, file);
}

export function enviarCurriculo(tenantId: string, resumeId: string, file: File): Promise<string> {
  const ext = DOCUMENTOS[file.type] ?? 'pdf';
  return enviar(
    `tenants/${tenantId}/business-curriculos/${resumeId}/curriculo-${randomUUID()}.${ext}`,
    file,
  );
}

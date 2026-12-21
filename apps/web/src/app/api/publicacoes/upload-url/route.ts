import { NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { hasPermission } from '@vl6/domain';
import { readWixMediaConfig, WixMediaStorageAdapter } from '@vl6/infra';
import { errorToLogContext, logger } from '@vl6/shared';
import { getCurrentSession } from '@/lib/auth/get-current-session';

export const runtime = 'nodejs';

const ALLOWED_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);
const MAX_SIZE_BYTES = 20 * 1024 * 1024;

/**
 * URL de envio direto do navegador ao Wix Media para o PDF e a capa de uma
 * Publicação de Irmão. Vai para a pasta restrita do Portal; o arquivo só é
 * mostrado pela rota /api/publicacoes/[id]/arquivo, que confere o grau.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const session = await getCurrentSession();
  const ctx = session?.authContext;
  if (
    !ctx ||
    !(hasPermission(ctx, 'memberCentral:update') || hasPermission(ctx, 'memberCentral:manage'))
  ) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }
  const config = readWixMediaConfig();
  if (!config) {
    return NextResponse.json(
      { error: 'O envio de arquivos ainda não está configurado no Portal.' },
      { status: 503 },
    );
  }
  let body: { fileName?: unknown; mimeType?: unknown; sizeBytes?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: 'invalid_body' }, { status: 400 });
  }
  const mimeType = typeof body.mimeType === 'string' ? body.mimeType : '';
  const sizeBytes = typeof body.sizeBytes === 'number' ? body.sizeBytes : 0;
  if (!ALLOWED_TYPES.has(mimeType)) {
    return NextResponse.json({ error: 'Use PDF, ou foto JPG, PNG ou WEBP.' }, { status: 400 });
  }
  if (sizeBytes > MAX_SIZE_BYTES) {
    return NextResponse.json({ error: 'Arquivo muito grande: o limite é 20 MB.' }, { status: 400 });
  }
  const fileName =
    typeof body.fileName === 'string' && body.fileName.trim()
      ? body.fileName.trim().slice(0, 120)
      : mimeType === 'application/pdf'
        ? 'publicacao.pdf'
        : 'capa.jpg';
  try {
    const uploadUrl = await new WixMediaStorageAdapter(config).generateUploadUrl({
      fileName,
      mimeType,
      sizeBytes: sizeBytes || undefined,
      destino: { tipo: 'restrito', categoria: 'Publicações dos Irmãos' },
    });
    return NextResponse.json({ uploadUrl });
  } catch (error) {
    logger.error('Falha ao gerar URL de envio da publicação', {
      route: 'POST /api/publicacoes/upload-url',
      ...errorToLogContext(error),
    });
    Sentry.captureException(error, { tags: { route: 'POST /api/publicacoes/upload-url' } });
    return NextResponse.json({ error: 'Falha ao preparar o envio.' }, { status: 502 });
  }
}

import { NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { hasPermission } from '@vl6/domain';
import { readWixMediaConfig, WixMediaStorageAdapter } from '@vl6/infra';
import { errorToLogContext, logger, type WixMediaDestino } from '@vl6/shared';
import { getCurrentSession } from '@/lib/auth/get-current-session';
import { resolvePalavraDoVeneravelAccess } from '@/modules/content/lib/palavra-do-veneravel-access';

export const runtime = 'nodejs';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const MAX_SIZE_BYTES = 20 * 1024 * 1024;

interface UploadUrlRequest {
  fileName?: unknown;
  mimeType?: unknown;
  sizeBytes?: unknown;
  titulo?: unknown;
  data?: unknown;
  categoria?: unknown;
}

/** "AAAA-MM-DD" vira meio-dia de Brasília; vazio ou inválido, agora. */
function parseDate(value: unknown): Date {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const parsed = new Date(`${value}T12:00:00-03:00`);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

/**
 * URL de envio direto do navegador para o Wix Media das fotos de uma
 * Notícia ou da Palavra do Venerável (substitui `/api/conteudo/blob-upload`
 * enquanto o Vercel Blob está suspenso). A foto já cai na pasta da
 * publicação: ano > mês > data e título (docs/architecture/27). O binário
 * não passa pela função da Vercel, então fotos de celular acima de 4,5 MB
 * continuam funcionando.
 *
 * Responde 503 `wix_not_configured` sem `WIX_API_KEY`; o formulário então
 * volta para o envio pelo Vercel Blob.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const session = await getCurrentSession();
  const podeEnviarFoto =
    session &&
    (hasPermission(session.authContext, 'news:create') ||
      hasPermission(session.authContext, 'news:update') ||
      (await resolvePalavraDoVeneravelAccess(session.authContext)).podePublicar);
  if (!podeEnviarFoto) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const config = readWixMediaConfig();
  if (!config) {
    return NextResponse.json({ error: 'wix_not_configured' }, { status: 503 });
  }

  let body: UploadUrlRequest;
  try {
    body = (await request.json()) as UploadUrlRequest;
  } catch {
    return NextResponse.json({ error: 'invalid_body' }, { status: 400 });
  }
  const mimeType = typeof body.mimeType === 'string' ? body.mimeType : '';
  const sizeBytes = typeof body.sizeBytes === 'number' ? body.sizeBytes : 0;
  if (!ALLOWED_TYPES.has(mimeType)) {
    return NextResponse.json({ error: 'Use foto JPG, PNG, WEBP ou GIF.' }, { status: 400 });
  }
  if (sizeBytes > MAX_SIZE_BYTES) {
    return NextResponse.json({ error: 'Foto muito grande: o limite é 20 MB.' }, { status: 400 });
  }
  const fileName =
    typeof body.fileName === 'string' && body.fileName.trim()
      ? body.fileName.trim().slice(0, 120)
      : 'foto.jpg';
  const titulo = typeof body.titulo === 'string' ? body.titulo.trim() : '';
  const categoria =
    typeof body.categoria === 'string' && body.categoria.trim()
      ? body.categoria.trim()
      : 'Notícias';
  const data = parseDate(body.data);
  const destino: WixMediaDestino = titulo
    ? { tipo: 'evento', data, titulo }
    : { tipo: 'mes', data, categoria: `${categoria} sem título` };

  try {
    const uploadUrl = await new WixMediaStorageAdapter(config).generateUploadUrl({
      fileName,
      mimeType,
      sizeBytes: sizeBytes || undefined,
      destino,
    });
    return NextResponse.json({ uploadUrl });
  } catch (error) {
    logger.error('Falha ao gerar URL de envio ao Wix Media', {
      route: 'POST /api/conteudo/wix-upload-url',
      ...errorToLogContext(error),
    });
    Sentry.captureException(error, { tags: { route: 'POST /api/conteudo/wix-upload-url' } });
    return NextResponse.json({ error: 'Falha ao preparar o envio.' }, { status: 502 });
  }
}

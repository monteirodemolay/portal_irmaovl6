import { NextResponse, type NextRequest } from 'next/server';
import { createServerContainer } from '@vl6/infra';
import { getCurrentTenant } from '@/lib/tenant/get-current-tenant';
import { fetchArchiveMediaBinary } from '@/modules/archive/lib/fetch-archive-media-binary';

export const runtime = 'nodejs';

/**
 * Binário público de foto do Acervo marcada pública e publicada — único
 * caminho anônimo para mídia do Acervo. Qualquer outro nível de acesso,
 * rascunho, oculto ou outro tenant responde 404, sem revelar existência.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ archiveMediaId: string }> },
): Promise<Response> {
  const current = await getCurrentTenant();
  if (!current) return NextResponse.json({ error: 'not_found' }, { status: 404 });
  const { archiveMediaId } = await params;
  const container = createServerContainer();
  const media = await container.repositories.archiveMedia.findById(archiveMediaId);
  if (
    !media ||
    media.tenantId !== current.tenant.id ||
    media.deletedAt ||
    media.mediaType !== 'foto' ||
    media.accessLevel !== 'publico' ||
    media.publicacaoStatus !== 'publicado'
  ) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }
  const binary = await fetchArchiveMediaBinary(container, current.tenant.id, archiveMediaId);
  if (!binary.ok) {
    return NextResponse.json(
      { error: binary.status === 404 ? 'not_found' : 'storage_unavailable' },
      { status: binary.status },
    );
  }
  return new NextResponse(binary.webStream, {
    headers: {
      'Content-Type': binary.mimeType,
      'Content-Disposition': 'inline',
      // s-maxage: a CDN da Vercel guarda a foto pública e não relê o
      // Firestore a cada visita.
      'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
    },
  });
}

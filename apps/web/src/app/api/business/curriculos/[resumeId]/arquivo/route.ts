import { NextResponse, type NextRequest } from 'next/server';
import { hasPermission, isResumeActive } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { getCurrentSession } from '@/lib/auth/get-current-session';

export const runtime = 'nodejs';

/**
 * Arquivo do currículo (guardado no Wix Media, pasta Restrito) entregue só
 * a Irmão logado, sem expor o endereço do arquivo na página.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ resumeId: string }> },
): Promise<Response> {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (!hasPermission(session.authContext, 'memberDirectory:read'))
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const { resumeId } = await params;
  const resume = await createServerContainer().businessRepositories.resumes.findById(resumeId);
  if (
    !resume ||
    resume.tenantId !== session.authContext.tenantId ||
    !isResumeActive(resume, new Date()) ||
    !resume.arquivoUrl
  ) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }
  const origem = await fetch(resume.arquivoUrl);
  if (!origem.ok || !origem.body)
    return NextResponse.json({ error: 'unavailable' }, { status: 502 });
  const nome = (resume.arquivoNome ?? 'curriculo').replace(/[^\w.\- ]+/g, '_');
  return new Response(origem.body, {
    headers: {
      'Content-Type': origem.headers.get('content-type') ?? 'application/octet-stream',
      'Content-Disposition': `inline; filename="${nome}"`,
      'Cache-Control': 'private, no-store',
    },
  });
}

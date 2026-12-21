import { NextResponse } from 'next/server';
import {
  canViewPublicationInPortal,
  isPublicationOnPublicSite,
  resolvePublicationViewer,
} from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { getCurrentSession } from '@/lib/auth/get-current-session';

export const runtime = 'nodejs';

/** Só buscamos arquivos guardados no Wix Media ou no Blob da Loja (sem SSRF). */
function origemPermitida(raw: string): boolean {
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:') return false;
    const h = url.hostname.toLowerCase();
    return (
      h === 'static.wixstatic.com' ||
      h.endsWith('.wixstatic.com') ||
      h.endsWith('.wixmp.com') ||
      h.endsWith('.public.blob.vercel-storage.com')
    );
  } catch {
    return false;
  }
}

/**
 * Entrega o PDF (`?tipo=pdf`, padrão) ou a capa (`?tipo=capa`) de uma
 * Publicação. Aprovada no site: qualquer pessoa. Fora disso, só quem o
 * Portal deixa ver (grau do cadastro). O endereço original não aparece.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await params;
  const tipo = new URL(request.url).searchParams.get('tipo') === 'capa' ? 'capa' : 'pdf';
  const container = createServerContainer();
  const pub = await container.repositories.memberPublication.findById(id).catch(() => null);
  if (!pub || pub.deletedAt) return new NextResponse('Não encontrado', { status: 404 });

  const publica = isPublicationOnPublicSite(pub);
  if (!publica) {
    const session = await getCurrentSession();
    if (!session || session.authContext.tenantId !== pub.tenantId) {
      return new NextResponse('Não encontrado', { status: 404 });
    }
    const viewer = await resolvePublicationViewer(
      { memberRepository: container.repositories.member },
      session.authContext,
    );
    if (!canViewPublicationInPortal(pub, viewer)) {
      return new NextResponse('Não encontrado', { status: 404 });
    }
  }

  const origem = tipo === 'capa' ? pub.capaUrl : pub.arquivoUrl;
  if (!origem || !origemPermitida(origem))
    return new NextResponse('Não encontrado', { status: 404 });
  const upstream = await fetch(origem, { cache: 'no-store' }).catch(() => null);
  if (!upstream || !upstream.ok || !upstream.body) {
    return new NextResponse('Arquivo indisponível', { status: 502 });
  }
  const nome = (pub.arquivoNome || `${pub.slug}.pdf`).replace(/["\r\n]/g, '');
  return new Response(upstream.body, {
    status: 200,
    headers: {
      'Content-Type':
        upstream.headers.get('content-type') ??
        (tipo === 'capa' ? 'image/jpeg' : 'application/pdf'),
      ...(tipo === 'pdf' ? { 'Content-Disposition': `inline; filename="${nome}"` } : {}),
      'Cache-Control': publica ? 'public, max-age=3600' : 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

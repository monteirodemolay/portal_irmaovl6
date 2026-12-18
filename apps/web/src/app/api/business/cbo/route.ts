import { NextResponse, type NextRequest } from 'next/server';
import { hasPermission } from '@vl6/domain';
import { getCurrentSession } from '@/lib/auth/get-current-session';
import { buscarCbo } from '@/lib/business/cbo';

export const runtime = 'nodejs';

/** Autocompletar de profissões (CBO 2002 com sinônimos). Só Irmão logado. */
export async function GET(request: NextRequest): Promise<Response> {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (!hasPermission(session.authContext, 'memberDirectory:read'))
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const q = request.nextUrl.searchParams.get('q') ?? '';
  return NextResponse.json(
    { itens: buscarCbo(q.slice(0, 80)) },
    { headers: { 'Cache-Control': 'private, max-age=3600' } },
  );
}

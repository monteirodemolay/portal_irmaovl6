import { NextResponse, type NextRequest } from 'next/server';
import { BUSINESS_PAGE_KIND_LABELS, hasPermission, isLivePage, normalizeText } from '@vl6/domain';
import { getCurrentSession } from '@/lib/auth/get-current-session';
import { getBusinessSnapshot } from '@/lib/business/snapshot';

export const runtime = 'nodejs';

/**
 * Busca de páginas pelo nome, para "Onde?" e para evitar página repetida
 * ("Encontramos uma página parecida"). Lê da foto em cache.
 */
export async function GET(request: NextRequest): Promise<Response> {
  const session = await getCurrentSession();
  if (!session) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  if (!hasPermission(session.authContext, 'memberDirectory:read'))
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  const q = normalizeText(request.nextUrl.searchParams.get('q')?.slice(0, 80));
  if (q.length < 2) return NextResponse.json({ itens: [] });
  const snap = await getBusinessSnapshot(session.authContext.tenantId);
  const partes = q.split(/\s+/);
  const itens = snap.pages
    .filter((p) => isLivePage(p))
    .filter((p) => {
      const alvo = normalizeText(`${p.nome} ${p.razaoSocial ?? ''}`);
      return partes.every((parte) => alvo.includes(parte));
    })
    .slice(0, 8)
    .map((p) => {
      const irmaos = new Set(
        snap.activities
          .filter((a) => a.deletedAt === null && !a.encerrada && a.pageId === p.id)
          .map((a) => a.memberId),
      ).size;
      return {
        id: p.id,
        nome: p.nome,
        tipo: BUSINESS_PAGE_KIND_LABELS[p.tipo],
        cidade: p.cidade,
        irmaos,
        unidades: p.unidades.map((u) => ({ id: u.id, nome: u.nome })),
      };
    });
  return NextResponse.json({ itens });
}

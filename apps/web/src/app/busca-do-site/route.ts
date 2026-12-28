import { NextResponse, type NextRequest } from 'next/server';
import { getCurrentSession } from '@/lib/auth/get-current-session';
import { getCurrentTenant } from '@/lib/tenant/get-current-tenant';
import { buscarNoticias, buscasDoPortal } from '@/modules/public-home/lib/busca-fontes';
import {
  MINIMO_PARA_BUSCAR,
  palavrasDoTermo,
  type GrupoBusca,
  type RespostaBusca,
} from '@/modules/public-home/lib/busca-site';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Busca da lupa do topo. Sem login responde só o que já é público no
 * Site. Com login, `getCurrentSession` aplica a trava do Portal e cada
 * fonte confere a permissão dela. A Loja vem do endereço ou da sessão,
 * nunca do navegador. O Portal não guarda o termo.
 */
export async function GET(request: NextRequest) {
  const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' };
  const termo = (request.nextUrl.searchParams.get('q') ?? '').trim().slice(0, 80);
  const vazio: RespostaBusca = { grupos: [], incompleto: false };
  if (palavrasDoTermo(termo).join('').length < MINIMO_PARA_BUSCAR) {
    return NextResponse.json(vazio, { headers });
  }

  const session = await getCurrentSession();
  const tenantId =
    session?.authContext.tenantId ?? (await getCurrentTenant().catch(() => null))?.tenant.id;
  if (!tenantId) return NextResponse.json(vazio, { headers });

  let incompleto = false;
  const seguro = async (buscar: () => Promise<GrupoBusca[]>): Promise<GrupoBusca[]> => {
    try {
      return await buscar();
    } catch {
      incompleto = true;
      return [];
    }
  };

  const partes = await Promise.all([
    ...(session ? buscasDoPortal(session, termo) : []).map((buscar) =>
      seguro(async () => [await buscar()]),
    ),
    seguro(() => buscarNoticias(tenantId, termo, Boolean(session))),
  ]);
  const grupos = partes.flat().filter((grupo) => grupo.itens.length > 0);
  return NextResponse.json({ grupos, incompleto } satisfies RespostaBusca, { headers });
}

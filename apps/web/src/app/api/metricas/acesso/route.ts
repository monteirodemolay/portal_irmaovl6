import { NextResponse, type NextRequest } from 'next/server';
import { createServerContainer, getAdminAuth } from '@vl6/infra';
import { SESSION_COOKIE_NAME } from '@/lib/auth/session';
import { registrarAcesso } from '@/modules/metricas/lib/registrar-acesso';

export const runtime = 'nodejs';

const HOST_DO_SITE = 'www.vl6.com.br';
const HOST_DO_PORTAL = 'portal.vl6.com.br';

/** Loja de cada domínio, guardada por 10 minutos (evita ler o banco a cada página). */
const lojaPorHost = new Map<string, { em: number; id: string | null }>();

async function lojaDoHost(host: string): Promise<string | null> {
  // O Site público usa o cadastro da Loja do Portal (igual ao middleware).
  const chave = host === HOST_DO_SITE ? HOST_DO_PORTAL : host;
  const guardado = lojaPorHost.get(chave);
  if (guardado && Date.now() - guardado.em < 10 * 60 * 1000) return guardado.id;
  const resultado = await createServerContainer().useCases.resolveTenantByHost.execute(chave);
  const id = resultado.ok ? resultado.value.id : null;
  lojaPorHost.set(chave, { em: Date.now(), id });
  return id;
}

/**
 * Recebe o aviso de página aberta (enviado pelo navegador) e grava nas
 * Métricas. Nunca falha para quem navega: qualquer erro vira 204.
 */
export async function POST(request: NextRequest) {
  try {
    const corpo = (await request.json().catch(() => null)) as {
      caminho?: unknown;
      novaVisita?: unknown;
      novoVisitanteHoje?: unknown;
      origem?: unknown;
    } | null;
    const caminho = typeof corpo?.caminho === 'string' ? corpo.caminho : null;
    if (!caminho || !caminho.startsWith('/') || caminho.startsWith('/api/')) {
      return new NextResponse(null, { status: 204 });
    }

    const host = (request.headers.get('host') ?? '').split(':')[0]?.toLowerCase() ?? '';
    const tenantId = await lojaDoHost(host);
    if (!tenantId) return new NextResponse(null, { status: 204 });
    const onde = host === HOST_DO_SITE ? 'site' : 'portal';

    // Só decodifica o cookie (sem ler o banco): diz quem é o Irmão logado.
    let userId: string | null = null;
    const cookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (cookie && onde === 'portal') {
      const decoded = await getAdminAuth()
        .verifySessionCookie(cookie, false)
        .catch(() => null);
      userId = decoded?.uid ?? null;
    }

    await registrarAcesso({
      tenantId,
      onde,
      caminho,
      userId,
      userAgent: request.headers.get('user-agent'),
      novaVisita: corpo?.novaVisita === true,
      novoVisitanteHoje: corpo?.novoVisitanteHoje === true,
      origem: typeof corpo?.origem === 'string' ? corpo.origem.slice(0, 120) : null,
    });
  } catch {
    // Métrica nunca derruba a navegação.
  }
  return new NextResponse(null, { status: 204 });
}

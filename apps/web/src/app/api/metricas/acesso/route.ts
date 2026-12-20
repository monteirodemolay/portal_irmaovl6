import { NextResponse, type NextRequest } from 'next/server';
import { createServerContainer, getAdminAuth } from '@vl6/infra';
import { SESSION_COOKIE_NAME } from '@/lib/auth/session';
import { lerAparelho } from '@/lib/audit/descrever-aparelho';
import {
  MAX_PAGINAS_POR_LOTE,
  ehTelaDaGestao,
  lerContatos,
  type LoteDeAcesso,
  type PaginaDoLote,
} from '@/modules/metricas/lib/lote';
import { nomeDaMarca, nomeDaOrigem, registrarLote } from '@/modules/metricas/lib/registrar-acesso';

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

/** Lê as páginas do corpo: o lote novo (`paginas`) ou o aviso antigo de uma página só. */
function lerPaginas(corpo: Record<string, unknown> | null): PaginaDoLote[] {
  if (!corpo) return [];
  if (Array.isArray(corpo.paginas)) {
    return corpo.paginas.slice(0, MAX_PAGINAS_POR_LOTE).flatMap((p: unknown) => {
      const o = p as { caminho?: unknown; em?: unknown } | null;
      return typeof o?.caminho === 'string'
        ? [{ caminho: o.caminho, em: typeof o.em === 'number' ? o.em : Date.now() }]
        : [];
    });
  }
  // Aba aberta antes da troca (19/12): ainda manda uma página por vez.
  return typeof corpo.caminho === 'string' ? [{ caminho: corpo.caminho, em: Date.now() }] : [];
}

/**
 * Recebe as páginas de uma visita (juntadas no navegador) e grava nas
 * Métricas. Nunca falha para quem navega: qualquer erro vira 204.
 */
export async function POST(request: NextRequest) {
  try {
    const corpo = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const paginas = lerPaginas(corpo).filter(
      (p) => p.caminho.startsWith('/') && !p.caminho.startsWith('/api/'),
    );
    const contatos = lerContatos(corpo?.contatos);
    if (paginas.length === 0 && Object.keys(contatos).length === 0) {
      return new NextResponse(null, { status: 204 });
    }

    const host = (request.headers.get('host') ?? '').split(':')[0]?.toLowerCase() ?? '';
    const tenantId = await lojaDoHost(host);
    if (!tenantId) return new NextResponse(null, { status: 204 });
    const noSite = host === HOST_DO_SITE;

    // Só decodifica o cookie (sem ler o banco): diz quem é o Irmão logado.
    // Desde o site único o cookie vale nos dois endereços, então o Irmão
    // logado no Site é reconhecido e sai da conta do público.
    let userId: string | null = null;
    const cookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (cookie) {
      const decoded = await getAdminAuth()
        .verifySessionCookie(cookie, false)
        .catch(() => null);
      userId = decoded?.uid ?? null;
    }

    // Telas da Gestão vão para um bloco à parte; o resto é Site ou Portal.
    const daGestao = paginas.filter((p) => ehTelaDaGestao(p.caminho));
    const doUso = paginas.filter((p) => !ehTelaDaGestao(p.caminho));
    const ondeDoUso: LoteDeAcesso['onde'] = noSite ? (userId ? 'siteIrmaos' : 'site') : 'portal';

    const novaVisita = corpo?.novaVisita === true;
    const marca = typeof corpo?.marca === 'string' ? nomeDaMarca(corpo.marca) : null;
    const referencia = typeof corpo?.origem === 'string' ? corpo.origem.slice(0, 120) : null;
    const base = {
      tenantId,
      userId,
      aparelho: lerAparelho(request.headers.get('user-agent')),
    };
    // A visita, a origem e os contatos ficam com o uso (Site ou Portal);
    // só vão para a Gestão quando o lote é todo de telas da Gestão.
    const extras = {
      novaVisita,
      novoVisitanteHoje: corpo?.novoVisitanteHoje === true,
      origem: novaVisita ? (marca ?? nomeDaOrigem(referencia)) : null,
      contatos,
    };
    const semExtras = { novaVisita: false, novoVisitanteHoje: false, origem: null };
    const lotes: LoteDeAcesso[] = [];
    if (doUso.length > 0 || daGestao.length === 0) {
      lotes.push({ ...base, onde: ondeDoUso, paginas: doUso, ...extras });
      if (daGestao.length > 0)
        lotes.push({ ...base, onde: 'gestao', paginas: daGestao, ...semExtras });
    } else {
      lotes.push({ ...base, onde: 'gestao', paginas: daGestao, ...extras });
    }
    // Um depois do outro (o mesmo Irmão é gravado nos dois), terminando no
    // lote da página mais recente, para a "última tela" ficar certa.
    const ultimaHora = (l: LoteDeAcesso) => Math.max(0, ...l.paginas.map((p) => p.em));
    lotes.sort((a, b) => ultimaHora(a) - ultimaHora(b));
    for (const l of lotes) await registrarLote(l);
  } catch {
    // Métrica nunca derruba a navegação.
  }
  return new NextResponse(null, { status: 204 });
}

import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE_NAME } from './lib/auth/session-constants';
import {
  GESTAO_VL6_CONSTRUCTION_PATH,
  GESTAO_VL6_PATH,
  PALAVRA_PUBLICAR_PATH,
  PORTAL_IRMAO_CONSTRUCTION_PATH,
  PORTAL_IRMAO_PATH,
} from './lib/auth/portal-routes';

export const TENANT_HOST_HEADER = 'x-tenant-host';
export const PATHNAME_HEADER = 'x-pathname';

// Prefixo das rotas do Administrador Geral (cross-tenant, docs/architecture
// /08 §8.3) — únicas que o layout raiz renderiza mesmo sem tenant resolvido
// pelo host (ver PLATFORM_ROUTE_PREFIX em app/layout.tsx).
export const PLATFORM_ROUTE_PREFIX = '/plataforma';

const PUBLIC_HOST = 'www.vl6.com.br';
const APEX_HOST = 'vl6.com.br';
const PORTAL_HOST = 'portal.vl6.com.br';

// Rotas públicas do site novo. No domínio público elas vivem sem o
// prefixo /inicio; no Portal, /inicio continua durante a transição.
const PUBLIC_ROUTE_PREFIXES = [
  '/a-maconaria',
  '/contato',
  '/ex-veneraveis',
  '/gestao',
  '/gestoes',
  '/historia',
  '/linha-do-tempo',
  '/noticias',
  '/palavra-do-veneravel',
  '/paramaconicas',
];

// Endereços antigos do Wix. O destino é a rota pública limpa; no Portal
// ela recebe o prefixo /inicio, no domínio público fica como está.
const LEGACY_PUBLIC_REDIRECTS = new Map<string, string>([
  ['/blog', '/noticias'],
  ['/blog/categories/noticias', '/noticias'],
  ['/blog/categories/notícias', '/noticias'],
  ['/noticias-antigas', '/noticias'],
  ['/notícias', '/noticias'],
  ['/blog/categories/palavra-do-veneravel', '/palavra-do-veneravel'],
  ['/amaconaria', '/a-maconaria'],
  ['/historia-antiga', '/historia'],
  ['/exveneraveis', '/ex-veneraveis'],
  ['/linhadotempo', '/linha-do-tempo'],
  ['/contact-5', '/contato'],
  ['/inquiry-services-page', '/contato'],
  ['/institucional', '/gestao'],
  ['/cópia-a-loja', '/gestao'],
  ['/copia-a-loja', '/gestao'],
  ['/galeria-antiga', '/historia'],
  ['/banda', '/paramaconicas'],
  ['/event-list', '/linha-do-tempo'],
  ['/file-share', '/contato'],
  ['/general-6', '/'],
]);

// A área do Irmão exige login. Fora dela ficam /login, a recuperação de
// senha, /offline e a página pública nova em /inicio (docs/architecture/26),
// alimentada só por campos públicos do banco do Portal. `/` decide na
// própria página: com sessão vai ao painel, sem sessão vai a /inicio.
const PROTECTED_PREFIXES = [
  // Endereços limpos de entrada (portal-routes.ts): sem sessão, o login
  // preserva o destino limpo; com sessão, o alias abaixo leva à rota de
  // construção, onde a trava Luís/Dino continua conferida no layout.
  PORTAL_IRMAO_PATH,
  GESTAO_VL6_PATH,
  '/dashboard',
  '/acervo',
  '/conhecimento',
  '/irmaos',
  '/avisos',
  '/biblioteca',
  '/arquivos',
  '/agenda',
  '/eventos',
  // Link de confirmação de presença enviado no WhatsApp.
  '/presenca',
  '/galeria',
  '/downloads',
  '/links-uteis',
  '/noticias',
  '/palavra-do-veneravel',
  '/admin',
  PLATFORM_ROUTE_PREFIX,
];

function normalizeHost(host: string): string {
  return host.split(':')[0]?.trim().toLowerCase() ?? '';
}

function isPublicRoute(pathname: string): boolean {
  return PUBLIC_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

// Alias limpo -> rota de construção atual, preservando a subrota.
// Redirect temporário (307) de propósito: a rota de construção continua
// sendo o endereço interno até a árvore mudar de lugar na virada, e os
// links salvos dela não quebram.
function cleanAliasDestination(pathname: string): string | null {
  if (matchesPrefix(pathname, PORTAL_IRMAO_PATH)) {
    return `${PORTAL_IRMAO_CONSTRUCTION_PATH}${pathname.slice(PORTAL_IRMAO_PATH.length)}`;
  }
  if (matchesPrefix(pathname, GESTAO_VL6_PATH)) {
    return `${GESTAO_VL6_CONSTRUCTION_PATH}${pathname.slice(GESTAO_VL6_PATH.length)}`;
  }
  return null;
}

// Publicar a Palavra é área fechada, não página pública: sem esta
// exceção, www.vl6.com.br/palavra-do-veneravel/publicar era reescrito
// para /inicio/palavra-do-veneravel/publicar e caía em 404 (slug
// inexistente). O destino válido é o link mantido no Portal, protegido
// por login, pela trava e pela conferência de Venerável da própria
// página; deslogado só chega à tela de login.
function isPalavraPublicarPath(pathname: string): boolean {
  return (
    pathname === PALAVRA_PUBLICAR_PATH ||
    pathname === `${PALAVRA_PUBLICAR_PATH}/` ||
    pathname === `/inicio${PALAVRA_PUBLICAR_PATH}` ||
    pathname === `/inicio${PALAVRA_PUBLICAR_PATH}/`
  );
}

function legacyPublicDestination(pathname: string, isPublicHost: boolean): string | null {
  const decoded = (() => {
    try {
      return decodeURIComponent(pathname);
    } catch {
      return pathname;
    }
  })();
  // No Portal, /galeria é área do Irmão. Só no domínio público ela é o
  // endereço antigo do Wix e cai na História, onde mora a memória visual.
  if (isPublicHost && decoded === '/galeria') return '/historia';
  if (decoded.startsWith('/post/')) {
    const slug = decoded.slice('/post/'.length).replace(/^\/+|\/+$/g, '');
    return slug ? `/noticias/${slug}` : '/noticias';
  }
  return LEGACY_PUBLIC_REDIRECTS.get(decoded) ?? null;
}

/**
 * Roda em Edge runtime — por isso não usa o Admin SDK aqui (incompatível
 * com Edge). Apenas: (1) propaga o host para os Server Components
 * resolverem o tenant via `ResolveTenantByHostUseCase`
 * (docs/architecture/07-fluxo-autenticacao.md §7.1); (2) faz um guard
 * barato de presença de cookie de sessão — a verificação criptográfica real
 * acontece no layout (Node.js runtime), que redireciona se o cookie for
 * inválido.
 *
 * Corte de domínio preparado em 17/12/2026, ainda sem trocar DNS:
 * www.vl6.com.br é a página principal pública, vl6.com.br redireciona
 * para www e portal.vl6.com.br continua sendo o Portal fechado. No host
 * público, o tenant resolve pelo mesmo cadastro do Portal e qualquer
 * rota fechada volta para o Portal, sem abrir área interna no www.
 */
export function middleware(request: NextRequest) {
  const host = normalizeHost(request.headers.get('host') ?? '');
  const pathname = request.nextUrl.pathname;
  const isPublicHost = host === PUBLIC_HOST;
  const isApexHost = host === APEX_HOST;

  if (isApexHost) {
    const url = new URL(request.url);
    url.protocol = 'https:';
    url.host = PUBLIC_HOST;
    url.port = '';
    return NextResponse.redirect(url, 308);
  }

  const requestHeaders = new Headers(request.headers);
  // O cadastro da Loja resolve pelo host do Portal. No domínio público,
  // usar o mesmo tenant evita página vazia e não cria cadastro paralelo.
  requestHeaders.set(TENANT_HOST_HEADER, isPublicHost ? PORTAL_HOST : host);
  requestHeaders.set(PATHNAME_HEADER, pathname);

  const legacyDestination = legacyPublicDestination(pathname, isPublicHost);
  if (legacyDestination) {
    const url = new URL(request.url);
    url.pathname = isPublicHost
      ? legacyDestination
      : legacyDestination === '/'
        ? '/inicio'
        : `/inicio${legacyDestination}`;
    return NextResponse.redirect(url, 308);
  }

  if (isPublicHost) {
    if (pathname === '/inicio' || pathname.startsWith('/inicio/')) {
      const url = new URL(request.url);
      url.pathname = pathname.slice('/inicio'.length) || '/';
      return NextResponse.redirect(url, 308);
    }

    // Imagem oficial de compartilhamento, pública no domínio principal
    // para a prévia do WhatsApp mostrar o brasão da Loja.
    if (pathname === '/compartilhar-verdadeira-luz') {
      return NextResponse.next({ request: { headers: requestHeaders } });
    }

    if (pathname === '/sitemap.xml' || pathname === '/robots.txt') {
      return NextResponse.next({ request: { headers: requestHeaders } });
    }

    // O aplicativo instalável é do Portal. No domínio público, manifesto
    // e service worker são os arquivos públicos próprios, servidos aqui
    // mesmo: sem redirecionamento para o Portal e sem bloqueio do
    // navegador. As páginas públicas não registram service worker.
    if (pathname === '/manifest.webmanifest' || pathname === '/sw.js') {
      const url = new URL(request.url);
      url.pathname = pathname === '/sw.js' ? '/sw-publico' : '/manifest-publico';
      return NextResponse.rewrite(url, { request: { headers: requestHeaders } });
    }

    // Ícones citados pelo manifesto público, servidos no próprio domínio.
    if (pathname.startsWith('/icons/')) {
      return NextResponse.next({ request: { headers: requestHeaders } });
    }

    // Exceções fechadas no domínio público: publicar a Palavra e os
    // endereços limpos do Portal/Gestão voltam para o Portal no mesmo
    // caminho limpo, sem expor área interna no www. `/gestao` público
    // não entra aqui e continua sendo a página da Gestão vigente.
    if (isPalavraPublicarPath(pathname) || cleanAliasDestination(pathname)) {
      const url = new URL(request.url);
      url.protocol = 'https:';
      url.host = PORTAL_HOST;
      url.port = '';
      if (isPalavraPublicarPath(pathname)) {
        url.pathname = PALAVRA_PUBLICAR_PATH;
      }
      return NextResponse.redirect(url, 308);
    }

    if (pathname === '/' || isPublicRoute(pathname)) {
      const url = new URL(request.url);
      url.pathname = pathname === '/' ? '/inicio' : `/inicio${pathname}`;
      return NextResponse.rewrite(url, { request: { headers: requestHeaders } });
    }

    // Login, administração e área do Irmão continuam só no Portal.
    const url = new URL(request.url);
    url.protocol = 'https:';
    url.host = PORTAL_HOST;
    url.port = '';
    return NextResponse.redirect(url, 308);
  }

  // Fronteira de prefixo: `/portal` protege o alias sem capturar
  // `/portal-em-aprimoramento`, que precisa abrir para quem a trava
  // barrou. Vale para todos os prefixos (ex.: `/admin` não captura
  // uma eventual rota `/administracao`).
  const isProtected = PROTECTED_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix));
  const hasSessionCookie = request.cookies.has(SESSION_COOKIE_NAME);
  // Clone do Site com login em pop-up (opção 1, 18/12/2026): somente
  // esta rota exata abre deslogada, mostrando fachada pública e login
  // na mesma página. A página decide no servidor: sem sessão, nenhum
  // dado fechado; com sessão barrada pela trava, aviso de
  // aprimoramento; com sessão autorizada, Área do Irmão no menu.
  // Nenhuma outra rota de /admin ganha exceção, e o www continua
  // redirecionando área fechada para o Portal, sem virada.
  const isSiteCloneLoginPopup = pathname === '/admin/novo/teste-irmao/site-logado';

  if (isProtected && !hasSessionCookie && !isSiteCloneLoginPopup) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', `${pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(loginUrl);
  }

  if (pathname.startsWith('/inicio/') && isPalavraPublicarPath(pathname)) {
    const url = new URL(request.url);
    url.pathname = PALAVRA_PUBLICAR_PATH;
    return NextResponse.redirect(url, 308);
  }

  const aliasDestination = cleanAliasDestination(pathname);
  if (aliasDestination) {
    const url = new URL(request.url);
    url.pathname = aliasDestination;
    return NextResponse.redirect(url, 307);
  }

  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api).*)'],
};

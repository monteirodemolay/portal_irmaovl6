import { NextResponse, type NextRequest } from 'next/server';
import {
  SESSION_COOKIE_MAX_AGE_MS,
  SESSION_COOKIE_NAME,
  SESSION_DOMAIN_MARKER,
  sessionCookieDomain,
} from './lib/auth/session-constants';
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
  '/publicacoes',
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

// Prévia do Site único (20/12/2026): nas prévias da Vercel e no
// computador de desenvolvimento, `?como=www` faz o endereço de prévia se
// comportar como www.vl6.com.br (e `?como=portal` volta ao normal). Só
// vale nesses hosts; em www e portal.vl6.com.br nada muda.
const PREVIA_SITE_COOKIE = 'vl6_previa_site';

function isPreviewHost(host: string): boolean {
  return host.endsWith('.vercel.app') || host === 'localhost' || host === '127.0.0.1';
}

function previewSiteMode(request: NextRequest, host: string): 'www' | 'portal' | null {
  if (!isPreviewHost(host)) return null;
  const como = request.nextUrl.searchParams.get('como');
  if (como === 'www' || como === 'portal') return como;
  return request.cookies.get(PREVIA_SITE_COOKIE)?.value === 'www' ? 'www' : 'portal';
}

function withPreviewCookie(
  response: NextResponse,
  request: NextRequest,
  host: string,
): NextResponse {
  if (!isPreviewHost(host)) return response;
  const como = request.nextUrl.searchParams.get('como');
  if (como === 'www' || como === 'portal') {
    response.cookies.set(PREVIA_SITE_COOKIE, como, { path: '/', sameSite: 'lax', httpOnly: true });
  }
  return response;
}

// Endereço limpo do Portal do Irmão no Site: /portal/<área> é servido
// pela rota atual do Portal, sem mostrar /admin/novo/teste-irmao.
function portalRewriteDestination(pathname: string): string | null {
  if (!matchesPrefix(pathname, PORTAL_IRMAO_PATH)) return null;
  return `${PORTAL_IRMAO_CONSTRUCTION_PATH}${pathname.slice(PORTAL_IRMAO_PATH.length)}`;
}

function constructionToClean(pathname: string): string | null {
  if (pathname === `${PORTAL_IRMAO_CONSTRUCTION_PATH}/site-logado`) return '/';
  if (!matchesPrefix(pathname, PORTAL_IRMAO_CONSTRUCTION_PATH)) return null;
  return `${PORTAL_IRMAO_PATH}${pathname.slice(PORTAL_IRMAO_CONSTRUCTION_PATH.length)}`;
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
 * www.vl6.com.br é a página principal pública e vl6.com.br redireciona
 * para www. Site único (aprovado por Luís em 20/12/2026): o Portal do
 * Irmão mora no próprio www, em /portal/<área>; área fechada sem login
 * volta à página inicial com o pop-up de login aberto. O
 * portal.vl6.com.br continua funcionando como antes, com os mesmos
 * endereços, para nenhum link salvo quebrar. No host público, o tenant
 * resolve pelo mesmo cadastro do Portal.
 */
export function middleware(request: NextRequest) {
  return moverSessaoParaDominio(request, rotear(request));
}

/**
 * Site único (20/12/2026): quem entrou antes da mudança tem o cookie de
 * sessão preso a um endereço só. Na primeira visita depois dela, o mesmo
 * cookie passa a valer para todo o domínio da Loja (www e portal), sem
 * pedir login de novo. Fora do domínio da Loja nada muda.
 */
function moverSessaoParaDominio(request: NextRequest, response: NextResponse): NextResponse {
  const domain = sessionCookieDomain(request.headers.get('host'));
  if (!domain) return response;
  const sessao = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!sessao || request.cookies.has(SESSION_DOMAIN_MARKER)) return response;
  const maxAge = Math.floor(SESSION_COOKIE_MAX_AGE_MS / 1000);
  const base = `Path=/; HttpOnly; SameSite=Lax; Secure`;
  response.headers.append(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax; Secure`,
  );
  response.headers.append(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=${sessao}; Domain=${domain}; Max-Age=${maxAge}; ${base}`,
  );
  response.headers.append(
    'Set-Cookie',
    `${SESSION_DOMAIN_MARKER}=1; Domain=${domain}; Max-Age=${maxAge}; ${base}`,
  );
  return response;
}

function rotear(request: NextRequest): NextResponse {
  const host = normalizeHost(request.headers.get('host') ?? '');
  const pathname = request.nextUrl.pathname;
  const previa = previewSiteMode(request, host);
  const isPublicHost = host === PUBLIC_HOST || previa === 'www';
  const isApexHost = host === APEX_HOST;

  // Imagens fixas da página inicial (public/inicio), como a da Palavra do
  // Venerável: são arquivos, não páginas, e passam direto em qualquer
  // endereço (Luís, 21/12/2026: a imagem aparecia quebrada no celular).
  if (/^\/inicio\/[\w.-]+\.(webp|png|jpe?g|svg|avif|gif)$/i.test(pathname)) {
    return NextResponse.next();
  }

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

    // Publicar a Palavra é área fechada, mesmo começando por
    // /palavra-do-veneravel: não entra na reescrita pública.
    if ((pathname === '/' || isPublicRoute(pathname)) && !isPalavraPublicarPath(pathname)) {
      const url = new URL(request.url);
      url.pathname = pathname === '/' ? '/inicio' : `/inicio${pathname}`;
      return withPreviewCookie(
        NextResponse.rewrite(url, { request: { headers: requestHeaders } }),
        request,
        host,
      );
    }

    // Site único (aprovado por Luís em 20/12/2026): o Portal do Irmão
    // mora no próprio Site. Nada mais é mandado para portal.vl6.com.br.
    // Endereço de construção vira o endereço limpo /portal/<área>.
    const limpo = constructionToClean(pathname);
    if (limpo) {
      const url = new URL(request.url);
      url.pathname = limpo;
      return NextResponse.redirect(url, 308);
    }

    const hasCookie = request.cookies.has(SESSION_COOKIE_NAME);
    const portalDestino = portalRewriteDestination(pathname);
    const fechado =
      Boolean(portalDestino) ||
      isPalavraPublicarPath(pathname) ||
      PROTECTED_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix));

    // Área fechada sem login: volta para a página inicial do Site com o
    // pop-up de login aberto, e depois do login segue para o destino.
    // A tela de login antiga também abre o pop-up no Site, mesmo com
    // cookie (se ele venceu, o pop-up pede o login de novo, sem laço).
    if ((fechado && !hasCookie) || pathname === '/login') {
      const destino =
        pathname === '/login'
          ? (request.nextUrl.searchParams.get('redirect') ?? PORTAL_IRMAO_PATH)
          : `${pathname}${request.nextUrl.search}`;
      const url = new URL(request.url);
      url.pathname = '/';
      url.search = '';
      url.searchParams.set(
        'entrar',
        destino.startsWith('/') && !destino.startsWith('//') ? destino : PORTAL_IRMAO_PATH,
      );
      return withPreviewCookie(NextResponse.redirect(url, 307), request, host);
    }
    if (portalDestino) {
      const url = new URL(request.url);
      url.pathname = portalDestino;
      // Os layouts do /admin decidem a casca pelo caminho: precisam ver a
      // rota real do Portal do Irmão, não o endereço limpo /portal, senão
      // a página abre dentro da casca da Gestão (achado no teste de Luís,
      // 20/12/2026).
      requestHeaders.set(PATHNAME_HEADER, portalDestino);
      return withPreviewCookie(
        NextResponse.rewrite(url, { request: { headers: requestHeaders } }),
        request,
        host,
      );
    }

    if (pathname.startsWith('/inicio/') && isPalavraPublicarPath(pathname)) {
      const url = new URL(request.url);
      url.pathname = PALAVRA_PUBLICAR_PATH;
      return NextResponse.redirect(url, 308);
    }

    const gestaoDestino = cleanAliasDestination(pathname);
    if (gestaoDestino) {
      const url = new URL(request.url);
      url.pathname = gestaoDestino;
      return NextResponse.redirect(url, 307);
    }

    return withPreviewCookie(
      NextResponse.next({ request: { headers: requestHeaders } }),
      request,
      host,
    );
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

// Imagens, fontes, vídeos e PDFs da pasta public não passam pelo
// middleware: são arquivos, não páginas, e cada passagem gastava CPU da
// cota grátis da Vercel (aviso de 75% em 21/12/2026). Ficam de fora só
// essas extensões; sw.js, manifest.webmanifest, robots.txt e sitemap.xml
// continuam passando, porque o domínio público trata esses endereços aqui.
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|api|.*\\.(?:png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|otf|mp4|webm|mp3|pdf)$).*)',
  ],
};

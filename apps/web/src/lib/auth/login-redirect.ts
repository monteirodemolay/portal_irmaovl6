/**
 * Destino pós-login seguro: só caminho interno do Portal. Sem isto, o link
 * direto do Venerável (/palavra-do-veneravel/publicar) caía em /login sem
 * destino e, depois de entrar, a pessoa parava na tela inicial em vez de
 * voltar para a publicação. Também impede open redirect para fora do site.
 */
const ORIGEM_INTERNA = 'https://portal.interno.invalid';

export function safeInternalRedirect(value: string | null | undefined): string | null {
  if (!value) return null;
  // Caracteres de controle (tab, quebra de linha) são descartados pelo
  // parser de URL do navegador: "/\t/site.externo" viraria "//site.externo".
  if (/[\u0000-\u001f\u007f]/.test(value)) return null;
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return null;
  }
  // Normaliza como o navegador faria e exige a mesma origem.
  let url: URL;
  try {
    url = new URL(value, ORIGEM_INTERNA);
  } catch {
    return null;
  }
  if (url.origin !== ORIGEM_INTERNA) return null;
  const destino = `${url.pathname}${url.search}${url.hash}`;
  if (destino === '/login' || destino.startsWith('/login?') || destino.startsWith('/login/')) {
    return null;
  }
  return destino;
}

export function loginUrlWithRedirect(pathname: string | null | undefined): string {
  const safe = safeInternalRedirect(pathname);
  return safe ? `/login?redirect=${encodeURIComponent(safe)}` : '/login';
}

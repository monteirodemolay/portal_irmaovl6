/**
 * Destino pós-login seguro: só caminho interno do Portal. Sem isto, o link
 * direto do Venerável (/palavra-do-veneravel/publicar) caía em /login sem
 * destino e, depois de entrar, a pessoa parava na tela inicial em vez de
 * voltar para a publicação. Também impede open redirect para fora do site.
 */
export function safeInternalRedirect(value: string | null | undefined): string | null {
  if (!value) return null;
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return null;
  }
  if (value === '/login' || value.startsWith('/login?') || value.startsWith('/login/')) {
    return null;
  }
  return value;
}

export function loginUrlWithRedirect(pathname: string | null | undefined): string {
  const safe = safeInternalRedirect(pathname);
  return safe ? `/login?redirect=${encodeURIComponent(safe)}` : '/login';
}

// Constantes puras, sem dependência do Admin SDK — importável pelo
// middleware (Edge runtime). A lógica que usa firebase-admin fica em
// `session.ts`, importado apenas por código que roda em Node.js runtime
// (Route Handlers, Server Components).
export const SESSION_COOKIE_NAME = '__vl6_session';
/** 5 dias — docs/architecture/07-fluxo-autenticacao.md §7.8. */
export const SESSION_COOKIE_MAX_AGE_MS = 5 * 24 * 60 * 60 * 1000;

/**
 * Site único (aprovado por Luís em 20/12/2026): no domínio da Loja, a
 * sessão vale para www.vl6.com.br e portal.vl6.com.br ao mesmo tempo,
 * para quem já está logado num endereço não precisar entrar de novo no
 * outro. Fora do domínio (prévias da Vercel, desenvolvimento), o cookie
 * continua restrito ao próprio endereço.
 */
export const SESSION_COOKIE_DOMAIN = '.vl6.com.br';

/** Marca de que o cookie de sessão já foi gravado no domínio da Loja. */
export const SESSION_DOMAIN_MARKER = '__vl6_sessao_dominio';

export function sessionCookieDomain(host: string | null | undefined): string | undefined {
  const bare = (host ?? '').split(':')[0]?.trim().toLowerCase() ?? '';
  return bare === 'vl6.com.br' || bare.endsWith('.vl6.com.br') ? SESSION_COOKIE_DOMAIN : undefined;
}

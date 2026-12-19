import 'server-only';
import { headers } from 'next/headers';
import { setAuditRequestContextProvider } from '@vl6/infra';
import { descreverAparelho } from './descrever-aparelho';

function caminhoDe(url: string | null): string | null {
  if (!url) return null;
  try {
    return new URL(url).pathname;
  } catch {
    return null;
  }
}

/**
 * Ensina a Auditoria a ler a requisição atual: IP, aparelho e a tela de onde
 * a ação partiu (o endereço da página que enviou o formulário). Quem fez só
 * é procurado na exclusão, que não traz o autor no próprio registro.
 */
setAuditRequestContextProvider(async (comUsuario) => {
  const h = await headers();
  const ip = h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || null;
  let usuarioId: string | null = null;
  if (comUsuario) {
    const { getCurrentSessionUnfiltered } = await import('@/lib/auth/get-current-session');
    usuarioId = (await getCurrentSessionUnfiltered())?.user.id ?? null;
  }
  return {
    usuarioId,
    ip,
    dispositivo: descreverAparelho(h.get('user-agent')),
    tela: caminhoDe(h.get('referer')),
  };
});

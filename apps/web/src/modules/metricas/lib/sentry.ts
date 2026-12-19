import 'server-only';

export interface ErroDoSentry {
  titulo: string;
  onde: string;
  vezes: number;
  pessoas: number;
  ultimaVez: Date | null;
  link: string;
}

export type ResultadoSentry =
  | { ok: true; erros: ErroDoSentry[]; totalSemana: number }
  | { ok: false; motivo: string };

/**
 * Erros dos últimos 7 dias, lidos do Sentry (onde o Portal já envia as
 * falhas). Precisa de um token de leitura no ambiente da Vercel
 * (`SENTRY_READ_TOKEN`, ou o `SENTRY_AUTH_TOKEN` se ele puder ler).
 */
export async function carregarErrosDoSentry(): Promise<ResultadoSentry> {
  const token = process.env.SENTRY_READ_TOKEN ?? process.env.SENTRY_AUTH_TOKEN;
  const org = process.env.SENTRY_ORG;
  const projeto = process.env.SENTRY_PROJECT;
  if (!token || !org || !projeto) {
    return { ok: false, motivo: 'O Sentry ainda não tem a chave de leitura configurada no Portal.' };
  }
  const base = process.env.SENTRY_URL ?? 'https://sentry.io';
  try {
    const resposta = await fetch(
      `${base}/api/0/projects/${org}/${projeto}/issues/?statsPeriod=7d&query=is%3Aunresolved&sort=freq&limit=15`,
      { headers: { Authorization: `Bearer ${token}` }, next: { revalidate: 300 } },
    );
    if (!resposta.ok) {
      return {
        ok: false,
        motivo:
          resposta.status === 401 || resposta.status === 403
            ? 'A chave do Sentry configurada não tem permissão de leitura.'
            : `O Sentry não respondeu agora (código ${resposta.status}).`,
      };
    }
    const lista = (await resposta.json()) as Array<{
      title?: string;
      culprit?: string;
      count?: string;
      userCount?: number;
      lastSeen?: string;
      permalink?: string;
    }>;
    const erros = lista.map((e) => ({
      titulo: e.title ?? 'Erro sem título',
      onde: e.culprit ?? '',
      vezes: Number(e.count ?? 0),
      pessoas: e.userCount ?? 0,
      ultimaVez: e.lastSeen ? new Date(e.lastSeen) : null,
      link: e.permalink ?? '',
    }));
    return { ok: true, erros, totalSemana: erros.reduce((s, e) => s + e.vezes, 0) };
  } catch {
    return { ok: false, motivo: 'Não foi possível falar com o Sentry agora.' };
  }
}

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
    // A lista por projeto só aceita 24h ou 14d e responde 400 para 7d.
    // A lista da organização aceita 7d; o projeto vai pelo número do DSN,
    // ou pelo nome na busca quando o DSN não estiver no ambiente.
    const dsn = process.env.SENTRY_DSN ?? process.env.NEXT_PUBLIC_SENTRY_DSN ?? '';
    const projetoId = dsn.match(/\/(\d+)\/?$/)?.[1];
    const busca = projetoId ? 'is:unresolved' : `is:unresolved project:${projeto}`;
    const params = new URLSearchParams({ statsPeriod: '7d', query: busca, sort: 'freq', limit: '15' });
    if (projetoId) params.set('project', projetoId);
    const resposta = await fetch(
      `${base}/api/0/organizations/${org}/issues/?${params.toString()}`,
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

import 'server-only';
import type { createServerContainer } from '@vl6/infra';
import { syncNewsToPublicPortal } from '@/lib/content/wix-public-sync';
import { isPalavraDoVeneravel } from './palavra-do-veneravel';

type ServerContainer = ReturnType<typeof createServerContainer>;

/**
 * Publica toda Palavra do Venerável agendada cujo dia/hora já venceu e
 * sincroniza cada uma com o Wix público, no mesmo momento.
 *
 * Quem chama: a rotina diária da Vercel (`/api/cron/publish-scheduled-palavras`,
 * meia-noite de Brasília) e as telas do Portal ao abrir (Início e página da
 * Palavra), para a hora escolhida valer mesmo entre uma rotina e outra.
 * Desde 20/12/2026 lê só as matérias ainda não publicadas (rascunhos e
 * agendadas), não as centenas de publicadas, para a abertura do Início
 * não gastar a cota do banco. Nunca lança: falha aqui não pode derrubar a
 * tela de quem só veio ler.
 */
export async function publishDuePalavras(
  container: ServerContainer,
  tenantId: string,
  now: Date = new Date(),
): Promise<number> {
  return (await publicarVencidasEInformarProxima(container, tenantId, now)).publicadas;
}

/**
 * Mesma publicação, devolvendo também quando vence a próxima Palavra
 * agendada (ISO) ou null. Os caches de Notícias e da página pública guardam
 * essa hora: quando ela passa, a próxima visita lê de novo e publica a
 * Palavra na hora certa, sem reler a lista a cada visita.
 */
export async function publicarVencidasEInformarProxima(
  container: ServerContainer,
  tenantId: string,
  now: Date = new Date(),
): Promise<{ publicadas: number; proximaAgendada: string | null }> {
  try {
    const naoPublicadas = await container.repositories.news.listUnpublished(tenantId);
    const agendadas = naoPublicadas.filter(
      (item) => isPalavraDoVeneravel(item) && !item.publicado && !item.deletedAt && item.publicarEm,
    );
    const vencidas = agendadas.filter(
      (item) => new Date(item.publicarEm as Date).getTime() <= now.getTime(),
    );
    const futuras = agendadas
      .map((item) => new Date(item.publicarEm as Date).getTime())
      .filter((time) => time > now.getTime())
      .sort((a, b) => a - b);
    let publicadas = 0;
    for (const palavra of vencidas) {
      const agendadoPara = new Date(palavra.publicarEm as Date);
      await container.repositories.news.update({
        ...palavra,
        publicado: true,
        status: 'active',
        dataPublicacao: palavra.dataPublicacao ?? agendadoPara,
        publicarEm: null,
        updatedAt: now,
      });
      publicadas += 1;
      // Sempre nos dois lugares: Portal e vl6.com.br (Wix).
      await syncNewsToPublicPortal(container, palavra.id).catch(() => undefined);
    }
    return {
      publicadas,
      proximaAgendada: futuras[0] !== undefined ? new Date(futuras[0]).toISOString() : null,
    };
  } catch {
    return { publicadas: 0, proximaAgendada: null };
  }
}

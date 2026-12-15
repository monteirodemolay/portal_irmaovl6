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
 * Nunca lança: falha aqui não pode derrubar a tela de quem só veio ler.
 */
export async function publishDuePalavras(
  container: ServerContainer,
  tenantId: string,
  now: Date = new Date(),
): Promise<number> {
  try {
    const page = await container.repositories.news.listAll(tenantId, { limit: 500 });
    const vencidas = page.items.filter(
      (item) =>
        isPalavraDoVeneravel(item) &&
        !item.publicado &&
        !item.deletedAt &&
        item.publicarEm &&
        new Date(item.publicarEm).getTime() <= now.getTime(),
    );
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
    return publicadas;
  } catch {
    return 0;
  }
}

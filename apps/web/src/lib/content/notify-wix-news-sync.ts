import 'server-only';

import { hasPermission } from '@vl6/domain';
import type { createServerContainer } from '@vl6/infra';
import { notifyAllActiveUsers } from '@/modules/notification/lib/notify-all-active-users';

type ServerContainer = ReturnType<typeof createServerContainer>;

/**
 * Avisa, pela Central de Notificações, somente quem pode publicar notícias
 * que uma matéria do site VL6 entrou no Portal como rascunho porque a
 * publicação falhou. Uma notificação por notícia, com chave de
 * deduplicação por notícia.
 */
export async function notifyNewsEditorsOfWixSync(
  container: ServerContainer,
  tenantId: string,
  imported: Array<{ newsId: string; titulo: string; publicado: boolean }>,
): Promise<void> {
  // Central de Notificações enxuta (docs/architecture/32): notícia que
  // entrou e foi publicada não avisa ninguém; só a que falhou pede ação.
  for (const item of imported.filter((noticia) => !noticia.publicado)) {
    await notifyAllActiveUsers(container, tenantId, {
      tipo: 'news',
      titulo: 'Notícia do site VL6 ficou como rascunho',
      mensagem: `"${item.titulo}" foi importada, mas a publicação falhou. Confira e publique.`,
      link: `/admin/conteudo/noticias/${item.newsId}`,
      actionLabel: 'Revisar',
      dedupeKey: (userId) => `wix-news-sync:${item.newsId}:${userId}`,
      audienceFilter: (_user, role) =>
        Boolean(
          role &&
          hasPermission(
            { uid: '', tenantId, roleId: role.id, permissions: role.permissoes },
            'news:publish',
          ),
        ),
    });
  }
}

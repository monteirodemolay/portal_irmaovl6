import 'server-only';

import { hasPermission } from '@vl6/domain';
import type { createServerContainer } from '@vl6/infra';
import { notifyAllActiveUsers } from '@/modules/notification/lib/notify-all-active-users';

type ServerContainer = ReturnType<typeof createServerContainer>;

/**
 * Avisa, pela Central de Avisos, somente quem pode publicar notícias que
 * uma matéria do site VL6 entrou no Portal (publicada ou, se a publicação
 * falhou, como rascunho). Uma notificação por notícia, com chave de
 * deduplicação por notícia.
 */
export async function notifyNewsEditorsOfWixSync(
  container: ServerContainer,
  tenantId: string,
  imported: Array<{ newsId: string; titulo: string; publicado: boolean }>,
): Promise<void> {
  for (const item of imported) {
    await notifyAllActiveUsers(container, tenantId, {
      tipo: 'news',
      titulo: item.publicado
        ? 'Notícia do site VL6 publicada no Portal'
        : 'Notícia do site VL6 ficou como rascunho',
      mensagem: item.publicado
        ? `"${item.titulo}" foi importada e publicada automaticamente.`
        : `"${item.titulo}" foi importada, mas a publicação falhou. Confira e publique.`,
      link: `/admin/conteudo/noticias/${item.newsId}`,
      actionLabel: item.publicado ? 'Ver' : 'Revisar',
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

'use server';

import { revalidatePath } from 'next/cache';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';

/** "Estou ciente" na Central de Notificações. */
export async function acknowledgeNotificationAction(notificationId: string): Promise<void> {
  const session = await requireSession();
  const container = createServerContainer();
  const result = await container.useCases.acknowledgeNotification.execute(
    session.authContext,
    notificationId,
  );
  if (!result.ok) throw new Error(result.error.message);

  revalidatePath('/', 'layout');
}

/**
 * Abriu a Central, ficou lido (docs/architecture/32): marca todas as não
 * lidas do próprio Irmão e o sino zera. Cada uma passa a sumir 15 dias
 * depois (`expiresAtAfterSeen`); a que exige ciência espera o "Estou ciente".
 */
export async function markAllNotificationsAsReadAction(): Promise<void> {
  const session = await requireSession();
  const container = createServerContainer();
  const page = await container.useCases.listMyNotifications.execute(session.authContext, {
    limit: 200,
  });
  const unread = page.items.filter((notification) => !notification.lida);

  await Promise.all(
    unread.map((notification) =>
      container.useCases.markNotificationAsRead.execute(session.authContext, notification.id),
    ),
  );

  revalidatePath('/', 'layout');
}

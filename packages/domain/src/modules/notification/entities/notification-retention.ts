import type { Notification } from './notification.entity';

/**
 * Central de Notificações enxuta (aprovada por Luís em 21/12/2026): a
 * notificação lida fica 15 dias em "Já vistas" e depois some sozinha. O
 * job diário arquiva o que passou de `expiresAt` e apaga de vez o que
 * está arquivado há 7 dias.
 */
export const READ_NOTIFICATION_RETENTION_DAYS = 15;

/**
 * Novo `expiresAt` de uma notificação lida ou confirmada em `at`: o menor
 * entre o prazo que ela já tinha e 15 dias depois. A que ainda espera
 * "Estou ciente" mantém o prazo, para nunca sumir antes da confirmação.
 */
export function expiresAtAfterSeen(notification: Notification, at: Date): Date | null {
  if (notification.requiresAcknowledgement && !notification.acknowledgedAt) {
    return notification.expiresAt;
  }
  const limit = new Date(at.getTime() + READ_NOTIFICATION_RETENTION_DAYS * 24 * 60 * 60 * 1000);
  if (!notification.expiresAt) return limit;
  return notification.expiresAt.getTime() < limit.getTime() ? notification.expiresAt : limit;
}

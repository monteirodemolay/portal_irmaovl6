import 'server-only';
import type { AnnouncementPriority, AuthContext } from '@vl6/domain';
import type { ServerContainer } from '@vl6/infra';
import type { NotificationPriority } from '@vl6/shared';
import { syncNewsToPublicPortal } from '@/lib/content/wix-public-sync';
import { notifyAllActiveUsers } from '@/modules/notification/lib/notify-all-active-users';

/**
 * Publicar ou retirar uma notícia e um aviso, sem depender de sessão nem de
 * tela: usado pelos botões, pela ficha do acontecimento e pela publicação
 * agendada. A permissão é conferida pelo caso de uso, com o contexto recebido.
 */

const PRIORIDADE_DO_AVISO: Record<AnnouncementPriority, NotificationPriority> = {
  baixa: 'normal',
  media: 'attention',
  alta: 'urgent',
};

/**
 * Conteúdo publicado não pode ficar preso a um acontecimento em rascunho: o
 * registro deixa o rascunho, sem entrar sozinho na Agenda.
 */
async function tirarAcontecimentoDoRascunho(
  container: ServerContainer,
  ctx: AuthContext,
  eventId: string | null | undefined,
): Promise<void> {
  if (!eventId) return;
  const event = await container.repositories.event.findById(eventId);
  if (!event || event.tenantId !== ctx.tenantId || !event.rascunho) return;
  await container.repositories.event.update({
    ...event,
    rascunho: false,
    exibirNaAgenda: false,
    updatedAt: new Date(),
    updatedBy: ctx.uid,
  });
}

/** Publica ou retira a notícia no Portal e leva a mudança ao Site da Loja. */
export async function publicarNoticia(
  container: ServerContainer,
  ctx: AuthContext,
  newsId: string,
  publicar: boolean,
) {
  const result = await container.useCases.publishNews.execute(ctx, newsId, publicar);
  if (!result.ok) throw new Error(result.error.message);
  if (publicar) await tirarAcontecimentoDoRascunho(container, ctx, result.value.eventId);
  // Falha do Wix não desfaz a publicação interna: fica gravada na notícia.
  await syncNewsToPublicPortal(container, newsId).catch(() => undefined);
  return result.value;
}

/** Publica ou retira o aviso; só notifica quando o próprio aviso pede. */
export async function publicarAviso(
  container: ServerContainer,
  ctx: AuthContext,
  announcementId: string,
  publicar: boolean,
) {
  const result = await container.useCases.publishAnnouncement.execute(
    ctx,
    announcementId,
    publicar,
  );
  if (!result.ok) throw new Error(result.error.message);
  const aviso = result.value;
  if (publicar) await tirarAcontecimentoDoRascunho(container, ctx, aviso.eventId);
  if (publicar && aviso.notificarIrmaos === true) {
    // `dedupeKey` por destinatário no formato `announcement:{id}:user:{uid}`
    // — além de idempotência, é a chave que o relatório de alcance
    // (`getAnnouncementReachReportAction`) usa pra encontrar todas as
    // notificações nascidas desta publicação.
    await notifyAllActiveUsers(container, ctx.tenantId, {
      tipo: 'announcement',
      titulo: aviso.titulo,
      mensagem: aviso.descricao,
      link: '/avisos',
      priority: PRIORIDADE_DO_AVISO[aviso.prioridade],
      expiresAt: aviso.dataExpiracao,
      requiresAcknowledgement: aviso.requiresAcknowledgement,
      actionLabel: aviso.requiresAcknowledgement ? 'Estou ciente' : undefined,
      dedupeKey: (userId) => `announcement:${announcementId}:user:${userId}`,
    });
  }
  return aviso;
}

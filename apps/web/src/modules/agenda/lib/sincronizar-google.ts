import 'server-only';
import * as Sentry from '@sentry/nextjs';
import { errorToLogContext, logger } from '@vl6/shared';
import { acontecimentoNaAgenda, type Event } from '@vl6/domain';
import type { ServerContainer } from '@vl6/infra';

/**
 * Fan-out "Agenda da Loja → Google Agenda" — dispara ao criar/editar um
 * evento VL6, mas nunca pode impedir a criação/edição em si: uma falha aqui
 * (token expirado, API do Google fora do ar) só é registrada em
 * observabilidade, nunca propagada pro admin que só queria salvar o evento.
 * Rascunho ou acontecimento fora da Agenda não vai para o Google de ninguém.
 */
export async function syncEventToConnectedGoogleCalendars(
  container: ServerContainer,
  tenantId: string,
  event: Event,
): Promise<void> {
  if (!acontecimentoNaAgenda(event)) return;
  try {
    const { failedUserIds } = await container.useCases.syncVl6EventToAllConnectedUsers.execute(
      tenantId,
      event,
    );
    if (failedUserIds.length > 0) {
      logger.error('Falha ao sincronizar evento VL6 com o Google Agenda de alguns Irmãos', {
        route: 'syncEventToConnectedGoogleCalendars',
        eventId: event.id,
        failedUserIds,
      });
    }
  } catch (error) {
    logger.error('Falha inesperada no fan-out Loja → Google Agenda', {
      route: 'syncEventToConnectedGoogleCalendars',
      eventId: event.id,
      ...errorToLogContext(error),
    });
    Sentry.captureException(error, {
      tags: { route: 'syncEventToConnectedGoogleCalendars', eventId: event.id },
    });
  }
}

import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Minha Agenda · Portal do Irmão VL6' };

import * as Sentry from '@sentry/nextjs';
import { hasPermission, resolveHeroPhoto } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { errorToLogContext, logger } from '@vl6/shared';
import { EmptyState, Lock, PageHero } from '@vl6/ui';
import { PageHeroPhotoUpload } from '@/components/member/page-hero-photo-upload';
import { requireSession } from '@/lib/auth/require-session';
import { getCurrentTenant } from '@/lib/tenant/get-current-tenant';
import { AgendaSidebar } from '@/modules/agenda/components/agenda-sidebar';
import { MyAgendaView } from '@/modules/agenda/components/my-agenda-view';
import type { GoogleCalendarEventSummary } from '@/modules/agenda/lib/calendar-item';

const ROUTE = '/agenda';

/**
 * A Agenda trabalha com o ano civil fechado. De janeiro a novembro, carrega
 * somente o ano vigente; em dezembro acrescenta janeiro do ano seguinte para
 * que a virada do calendário já apareça sem abrir todo o próximo exercício.
 */
function buildRange(): { from: Date; to: Date } {
  const now = new Date();
  const year = now.getFullYear();
  const isDecember = now.getMonth() === 11;
  return {
    from: new Date(year, 0, 1, 0, 0, 0, 0),
    to: isDecember
      ? new Date(year + 1, 0, 31, 23, 59, 59, 999)
      : new Date(year, 11, 31, 23, 59, 59, 999),
  };
}

/**
 * Isola cada origem (VL6/pessoal/Google) — se uma consulta falhar (ex.:
 * índice do Firestore ainda não publicado em produção), as outras origens
 * continuam funcionando em vez de derrubar a página inteira no boundary
 * global de erro.
 */
async function safeFetch<T>(resource: string, fallback: T, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    logger.error(`Falha ao carregar "${resource}" na Minha Agenda`, {
      route: ROUTE,
      ...errorToLogContext(error),
    });
    Sentry.captureException(error, { tags: { route: ROUTE, resource } });
    return fallback;
  }
}

export default async function AgendaPage() {
  const [session, current] = await Promise.all([requireSession(), getCurrentTenant()]);
  if (!current) return null;
  const container = createServerContainer();
  const { from, to } = buildRange();

  const canReadVl6 = hasPermission(session.authContext, 'event:read');
  const canManageHeroPhoto = hasPermission(session.authContext, 'tenant:manage');
  const heroPhoto = resolveHeroPhoto(current.tenant, 'agenda');

  const [
    vl6Events,
    personalEvents,
    googleConnection,
    personalTasks,
    personalNotes,
    paramasonicEntities,
  ] = await Promise.all([
    canReadVl6
      ? safeFetch('eventos VL6', [], () =>
          container.useCases.listEventsInRange.execute(session.authContext, { from, to }),
        )
      : Promise.resolve([]),
    safeFetch('compromissos pessoais', [], () =>
      container.useCases.listMyPersonalEvents.execute(session.authContext, { from, to }),
    ),
    safeFetch('conexão com o Google Agenda', null, () =>
      container.repositories.googleCalendarConnection.findByUserId(
        session.authContext.tenantId,
        session.authContext.uid,
      ),
    ),
    safeFetch('minhas tarefas', [], () =>
      container.useCases.listMyPersonalTasks.execute(session.authContext),
    ),
    safeFetch('minhas anotações', [], () =>
      container.useCases.listMyPersonalNotes.execute(session.authContext),
    ),
    canReadVl6
      ? safeFetch('entidades paramaçônicas', [], () =>
          container.repositories.paramasonicEntity.listByTenant(session.authContext.tenantId),
        )
      : Promise.resolve([]),
  ]);

  const paramasonicEntityNames = Object.fromEntries(
    paramasonicEntities.map((entity) => [
      entity.id,
      entity.unitNumber ? `${entity.shortName} nº ${entity.unitNumber}` : entity.shortName,
    ]),
  );

  // Cache local (nunca chama a Calendar API a cada render) — só populado
  // quando conectado e com a preferência "exibir eventos Google" ligada.
  const googleEvents: GoogleCalendarEventSummary[] =
    googleConnection && googleConnection.preferences.exibirEventosGoogle
      ? await safeFetch('eventos Google em cache', [], async () =>
          (
            await container.repositories.googleCalendarEventCache.listByUser(
              session.authContext.tenantId,
              session.authContext.uid,
            )
          ).map((event) => ({
            id: event.googleEventId,
            titulo: event.titulo,
            inicio: event.inicio,
            fim: event.fim,
            local: event.local,
          })),
        )
      : [];

  return (
    <div className="flex flex-col gap-6">
      <PageHero
        kicker="Agenda Central VL6"
        title="Tudo que acontece na Loja, em um só lugar"
        description="Sessões, eventos, Paramaçônicas, compromissos pessoais e calendários conectados em uma visão única."
        photoUrl={heroPhoto?.url}
        photoPosicao={heroPhoto?.posicao}
        actions={
          canManageHeroPhoto && (
            <PageHeroPhotoUpload
              pageKey="agenda"
              path="/agenda"
              hasPhoto={Boolean(heroPhoto)}
              initialPosicao={heroPhoto?.posicao ?? 50}
            />
          )
        }
      />

      {!canReadVl6 && (
        <EmptyState
          icon={<Lock size={18} strokeWidth={1.75} />}
          title="Eventos da Loja indisponíveis"
          description="Sua função não tem acesso à Agenda institucional. Seus compromissos pessoais continuam abaixo."
          className="border-border rounded-xl border bg-white py-6"
        />
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        <MyAgendaView
          vl6Events={vl6Events}
          personalEvents={personalEvents}
          googleEvents={googleEvents}
          paramasonicEntityNames={paramasonicEntityNames}
          personalNotes={personalNotes}
        />
        <AgendaSidebar
          personalTasks={personalTasks}
          personalNotes={personalNotes}
          googleConnection={googleConnection}
        />
      </div>
    </div>
  );
}

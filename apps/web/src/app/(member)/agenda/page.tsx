import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Meus compromissos · Portal do Irmão VL6' };

import * as Sentry from '@sentry/nextjs';
import { hasPermission, resolveHeroPhoto } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { errorToLogContext, logger } from '@vl6/shared';
import { PageHero } from '@vl6/ui';
import Link from '@/components/link';
import { PageHeroPhotoUpload } from '@/components/member/page-hero-photo-upload';
import { requireSession } from '@/lib/auth/require-session';
import { getCurrentTenant } from '@/lib/tenant/get-current-tenant';
import { AgendaSidebar } from '@/modules/agenda/components/agenda-sidebar';
import { MyAgendaView } from '@/modules/agenda/components/my-agenda-view';
import type { GoogleCalendarEventSummary } from '@/modules/agenda/lib/calendar-item';

const ROUTE = '/agenda';

/**
 * Meus compromissos: só o que é do próprio Irmão (pessoais, Google, tarefas e
 * anotações). Sessões, reuniões e eventos ficam na Agenda da Loja
 * (`/portal/agenda`), a única Agenda do Portal.
 *
 * A página trabalha com o ano civil fechado. De janeiro a novembro, carrega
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
    logger.error(`Falha ao carregar "${resource}" em Meus compromissos`, {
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

  const [vl6Events, personalEvents, googleConnection, personalTasks, personalNotes] =
    await Promise.all([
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
    ]);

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
        kicker="Só o Irmão vê"
        title="Meus compromissos"
        description="Compromissos particulares, Google Agenda, tarefas e anotações do próprio Irmão."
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

      <p className="m-0 text-sm">
        Sessões, reuniões e eventos ficam na{' '}
        <Link href="/portal/agenda" className="text-primary font-semibold underline">
          Agenda da Loja
        </Link>
        .
      </p>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_320px]">
        <MyAgendaView
          vl6Events={vl6Events}
          personalEvents={personalEvents}
          googleEvents={googleEvents}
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

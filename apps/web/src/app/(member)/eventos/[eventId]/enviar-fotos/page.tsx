import type { Metadata } from 'next';
import Link from '@/components/layout/context-link';
import { notFound } from 'next/navigation';
import { createServerContainer } from '@vl6/infra';
import { ARCHIVE_CONTRIBUTION_STATUS_LABELS } from '@vl6/shared';
import { Badge, CalendarDays, Card } from '@vl6/ui';
import { requireSession } from '@/lib/auth/require-session';
import { EventPhotoContributionForm } from '@/modules/archive/components/event-photo-contribution-form';
import { formatEventDate } from '@/modules/dashboard/lib/format-event-date';

export const metadata: Metadata = { title: 'Enviar fotos do evento · Portal do Irmão VL6' };

function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(
    new Date(date),
  );
}

/**
 * Contribuição de fotos de um evento específico: o Irmão envia fotos do
 * celular, elas ficam pendentes de curadoria e, aprovadas, entram no
 * álbum do evento no Acervo. O Irmão acompanha aqui o status das próprias
 * fotos enviadas para este evento.
 */
export default async function SendEventPhotosPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const session = await requireSession();
  const { eventId } = await params;

  const container = createServerContainer();
  const event = await container.repositories.event.findById(eventId);
  if (!event || event.tenantId !== session.authContext.tenantId || event.deletedAt) {
    notFound();
  }

  const myContributions = (
    await container.useCases.listMyArchiveContributions.execute(session.authContext)
  ).filter((contribution) => contribution.eventId === eventId);

  const { weekday, timeRange } = formatEventDate(event.dataInicio, event.dataFim);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-accent text-[11px] font-semibold uppercase tracking-wider">
          Contribuir com fotos
        </p>
        <h1 className="font-display mt-1 text-2xl font-semibold">{event.titulo}</h1>
        <p className="text-muted mt-1 flex items-center gap-1.5 text-sm">
          <CalendarDays size={14} /> {weekday}, {timeRange}
          {event.local ? ` · ${event.local}` : ''}
        </p>
        <p className="text-muted mt-3 max-w-xl text-sm leading-6">
          Tem fotos deste evento no celular? Envie aqui. A Administração confere se são mesmo
          deste evento e publica as aprovadas no álbum, com seu nome como autor. Nada aparece
          antes dessa conferência.
        </p>
      </div>

      <Card className="p-5 shadow-none">
        <EventPhotoContributionForm eventId={eventId} />
      </Card>

      <section aria-labelledby="my-event-photos-title">
        <h2 id="my-event-photos-title" className="font-display text-lg font-semibold">
          Minhas fotos deste evento
        </h2>
        {myContributions.length === 0 ? (
          <p className="text-muted mt-2 text-sm">
            Você ainda não enviou fotos para este evento.
          </p>
        ) : (
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {myContributions.map((contribution) => (
              <li
                key={contribution.id}
                className="border-border bg-surface flex gap-3 rounded-[13px] border p-3"
              >
                {contribution.arquivoUrl && (
                  // Miniatura da própria foto enviada pelo Irmão.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={contribution.arquivoUrl}
                    alt="Foto enviada por você"
                    className="h-20 w-20 shrink-0 rounded-lg object-cover"
                  />
                )}
                <div className="min-w-0">
                  <Badge
                    variant={
                      contribution.moderacaoStatus === 'aprovada'
                        ? 'success'
                        : contribution.moderacaoStatus === 'rejeitada'
                          ? 'destructive'
                          : 'warning'
                    }
                  >
                    {ARCHIVE_CONTRIBUTION_STATUS_LABELS[contribution.moderacaoStatus]}
                  </Badge>
                  <p className="text-muted mt-2 text-xs">
                    Enviada em {formatDateTime(contribution.createdAt)}
                  </p>
                  {contribution.moderacaoStatus === 'aprovada' && (
                    <Link
                      href={`/acervo/eventos/${eventId}`}
                      className="text-accent mt-1 inline-block text-sm font-medium hover:underline"
                    >
                      Ver no álbum do evento
                    </Link>
                  )}
                  {contribution.moderacaoStatus === 'rejeitada' &&
                    contribution.motivoRejeicao && (
                      <p className="mt-1 text-sm text-red-700">
                        <strong>Motivo:</strong> {contribution.motivoRejeicao}
                      </p>
                    )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

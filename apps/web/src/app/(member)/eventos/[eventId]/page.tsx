import { acontecimentoPublicado } from '@vl6/domain';
import { notFound } from 'next/navigation';
import { createServerContainer } from '@vl6/infra';
import { EVENT_KIND_LABELS, eventLocationKey } from '@vl6/shared';
import { Badge, Button, CalendarDays, Camera, Card, Clock, MapPin } from '@vl6/ui';
import Link from '@/components/layout/context-link';
import { requirePagePermission } from '@/lib/auth/require-permission';
import { AttendanceButtons } from '@/modules/agenda/components/attendance-buttons';
import { EventMapLink } from '@/modules/agenda/components/event-map-link';
import { formatEventDate } from '@/modules/dashboard/lib/format-event-date';

/**
 * Ficha de um Evento — rota antiga, hoje só alcançada por links que
 * apontam pro `id` diretamente (ex.: Constelação da Memória), já que os
 * pontos de entrada normais do Portal abrem a gaveta da Agenda
 * (`AgendaOpenButton`) em vez de navegar pra cá. Restilizada no mesmo
 * padrão visual dos cartões "Próxima sessão"/"Próximo evento" do Início
 * (`NextSessionCard`/`NextLodgeEventCard`) —
 * antes usava `Card`s genéricos "Quando"/"Descrição" bem mais simples que
 * o resto do Portal.
 */
export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ eventId: string }>;
}) {
  const session = await requirePagePermission('event:read');
  const { eventId } = await params;

  const container = createServerContainer();
  const event = await container.repositories.event.findById(eventId);
  if (!event || event.tenantId !== session.authContext.tenantId || !acontecimentoPublicado(event))
    notFound();

  const member = await container.repositories.member.findByUserId(
    session.authContext.tenantId,
    session.authContext.uid,
  );
  const myAttendance = member
    ? await container.repositories.eventAttendance.findByEventAndMember(eventId, member.id)
    : null;

  const { day, month, weekday, timeRange } = formatEventDate(event.dataInicio, event.dataFim);
  const endereco = await container.useCases.listEventLocations
    .execute(session.authContext, { incluirArquivados: true })
    .then(
      (locations) =>
        locations.find((l) => eventLocationKey(l.nome) === eventLocationKey(event.local))
          ?.endereco ?? null,
    )
    .catch(() => null);

  return (
    <div className="flex flex-col gap-6">
      <Card className="from-primary to-primary-dark relative flex flex-col gap-4 overflow-hidden bg-gradient-to-br p-6 text-white shadow-sm">
        <CalendarDays
          size={140}
          strokeWidth={1}
          className="text-accent/10 pointer-events-none absolute -right-8 -top-8"
        />

        <div className="relative flex items-start gap-4">
          <div className="flex w-16 shrink-0 flex-col items-center rounded-xl bg-white/10 py-3 ring-1 ring-white/15">
            <span className="text-2xl font-bold leading-none">{day}</span>
            <span className="text-accent mt-1 text-xs font-semibold uppercase leading-none">
              {month}
            </span>
          </div>
          <div className="min-w-0 pt-1">
            <Badge variant="accent" className="bg-accent text-primary-dark">
              {EVENT_KIND_LABELS[event.tipo]}
            </Badge>
            <h1 className="vl6-titulo-tela mt-1.5">{event.titulo}</h1>
          </div>
        </div>

        <div className="relative flex flex-col gap-1.5 text-sm text-white/70">
          <p className="flex items-center gap-1.5">
            <Clock size={14} /> {weekday}, {timeRange}
          </p>
          <p className="flex flex-wrap items-center gap-1.5">
            <MapPin size={14} /> {event.local}
            <EventMapLink
              local={event.local}
              endereco={endereco}
              className="text-accent ml-1 text-xs font-semibold underline"
            />
          </p>
        </div>

        {event.descricao && (
          <p className="relative whitespace-pre-line text-sm text-white/80">{event.descricao}</p>
        )}
      </Card>

      <Card className="flex flex-col gap-3 p-5 shadow-none">
        <h2 className="vl6-section-title">Fotos deste evento</h2>
        <p className="text-muted text-sm leading-6">
          Tem fotos no celular? Contribua com o álbum do evento. A Administração confere e publica
          as aprovadas com seu nome como autor.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="accent" className="w-fit">
            <Link href={`/eventos/${eventId}/enviar-fotos`}>
              <Camera size={16} /> Enviar fotos
            </Link>
          </Button>
          <Button asChild variant="outline" className="w-fit">
            <Link href={`/acervo/eventos/${eventId}`}>Ver álbum do evento</Link>
          </Button>
        </div>
      </Card>

      {event.exigeConfirmacaoPresenca && (
        <Card className="flex flex-col gap-3 p-5 shadow-none">
          <h2 className="vl6-section-title">Confirmação de presença</h2>
          {myAttendance && (
            <Badge variant="outline" className="w-fit">
              Sua resposta atual: {myAttendance.statusPresenca}
            </Badge>
          )}
          <AttendanceButtons
            eventId={eventId}
            currentStatus={myAttendance?.statusPresenca ?? null}
          />
        </Card>
      )}
    </div>
  );
}

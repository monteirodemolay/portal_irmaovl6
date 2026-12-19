import { notFound } from 'next/navigation';
import { createServerContainer } from '@vl6/infra';
import { EVENT_KIND_LABELS } from '@vl6/shared';
import { Badge, CalendarDays, Card, Clock, MapPin } from '@vl6/ui';
import Link from '@/components/layout/context-link';
import { requirePagePermission } from '@/lib/auth/require-permission';
import { AttendanceButtons } from '@/modules/agenda/components/attendance-buttons';
import { formatEventDate } from '@/modules/dashboard/lib/format-event-date';

export const metadata = { title: 'Confirmar presença' };

const RESPOSTA_LABEL = {
  confirmado: 'Você confirmou presença.',
  recusado: 'Você avisou que não poderá ir.',
  pendente: 'Você está na lista de espera.',
} as const;

/**
 * Página do link de confirmação enviado no grupo de WhatsApp (Luís,
 * 19/12/2026). Um link por evento para o grupo todo: o Irmão entra no
 * Portal (o layout pede login e devolve para cá), vê o evento e responde.
 * Só funciona em evento de presença indispensável; nos demais mostra que
 * não há confirmação. Os Irmãos veem só os nomes de quem confirmou, como
 * na lista do grupo.
 */
export default async function PresencePage({ params }: { params: Promise<{ eventId: string }> }) {
  const session = await requirePagePermission('event:read');
  const { eventId } = await params;

  const container = createServerContainer();
  const event = await container.repositories.event.findById(eventId);
  if (!event || event.tenantId !== session.authContext.tenantId || event.deletedAt) notFound();

  const { day, month, weekday, timeRange } = formatEventDate(event.dataInicio, event.dataFim);
  const jaPassou = +new Date(event.dataFim ?? event.dataInicio) < Date.now();

  const member = await container.repositories.member.findByUserId(
    session.authContext.tenantId,
    session.authContext.uid,
  );

  const pede = event.exigeConfirmacaoPresenca;
  const [minha, respostas] = pede
    ? await Promise.all([
        member
          ? container.repositories.eventAttendance.findByEventAndMember(eventId, member.id)
          : Promise.resolve(null),
        container.repositories.eventAttendance.listByEvent(eventId),
      ])
    : [null, []];

  const confirmadas = respostas
    .filter((r) => r.statusPresenca === 'confirmado')
    .sort(
      (a, b) =>
        (a.respondidoEm ? +new Date(a.respondidoEm) : 0) -
        (b.respondidoEm ? +new Date(b.respondidoEm) : 0),
    );
  const nomes = (
    await Promise.all(confirmadas.map((r) => container.repositories.member.findById(r.memberId)))
  )
    .map((m) => m?.nomeCompleto)
    .filter((nome): nome is string => Boolean(nome));

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <Card className="from-primary to-primary-dark relative flex flex-col gap-4 overflow-hidden bg-gradient-to-br p-6 text-white shadow-sm">
        <CalendarDays
          size={140}
          strokeWidth={1}
          className="text-accent/10 pointer-events-none absolute -right-8 -top-8"
        />
        <p className="text-accent relative text-xs font-semibold uppercase tracking-widest">
          Confirmação de presença
        </p>
        <div className="relative flex items-start gap-4">
          <div className="flex w-16 shrink-0 flex-col items-center rounded-xl bg-white/10 py-3 ring-1 ring-white/15">
            <span className="text-2xl font-bold leading-none">{day}</span>
            <span className="text-accent mt-1 text-[11px] font-semibold uppercase leading-none">
              {month}
            </span>
          </div>
          <div className="min-w-0 pt-1">
            <Badge variant="accent" className="bg-accent text-primary-dark">
              {EVENT_KIND_LABELS[event.tipo]}
            </Badge>
            <p className="font-display mt-1.5 text-xl font-semibold">{event.titulo}</p>
          </div>
        </div>
        <div className="relative flex flex-col gap-1.5 text-sm text-white/70">
          <p className="flex items-center gap-1.5">
            <Clock size={14} /> {weekday}, {timeRange}
          </p>
          {event.local && (
            <p className="flex items-center gap-1.5">
              <MapPin size={14} /> {event.local}
            </p>
          )}
          {event.chegadaSugerida && <p>Chegada: {event.chegadaSugerida}</p>}
          {event.traje && <p>Traje: {event.traje}</p>}
        </div>
      </Card>

      {!pede ? (
        <Card className="p-5 text-sm shadow-none">
          Este evento não pede confirmação de presença.{' '}
          <Link href="/agenda" className="font-semibold underline">
            Ver a Agenda
          </Link>
        </Card>
      ) : (
        <>
          <Card className="flex flex-col gap-3 p-5 shadow-none">
            <p className="font-display text-base font-semibold">Presença indispensável</p>
            {jaPassou ? (
              <p className="text-muted text-sm">Este evento já aconteceu.</p>
            ) : !member ? (
              <p className="text-muted text-sm">
                Sua conta não está ligada a um cadastro de Irmão, então não dá para responder por
                aqui. Fale com a Secretaria.
              </p>
            ) : (
              <>
                <p className="text-muted text-sm">
                  {minha ? RESPOSTA_LABEL[minha.statusPresenca] : 'Você ainda não respondeu.'}
                </p>
                <AttendanceButtons
                  eventId={eventId}
                  currentStatus={minha?.statusPresenca ?? null}
                />
              </>
            )}
          </Card>

          <Card className="flex flex-col gap-3 p-5 shadow-none">
            <p className="font-display text-base font-semibold">
              Confirmados ({nomes.length}
              {event.capacidadeMaxima !== null ? ` de ${event.capacidadeMaxima}` : ''})
            </p>
            {nomes.length === 0 ? (
              <p className="text-muted text-sm">Ninguém confirmou ainda.</p>
            ) : (
              <ol className="list-decimal space-y-1 pl-5 text-sm">
                {nomes.map((nome, i) => (
                  <li key={`${nome}-${i}`}>{nome}</li>
                ))}
              </ol>
            )}
          </Card>
        </>
      )}
    </div>
  );
}

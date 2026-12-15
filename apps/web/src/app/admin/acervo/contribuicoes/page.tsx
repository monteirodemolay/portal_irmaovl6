import { createServerContainer } from '@vl6/infra';
import type { ArchiveContribution, Event } from '@vl6/domain';
import { ARCHIVE_CONTRIBUTION_STATUS_LABELS, ARCHIVE_CONTRIBUTION_TYPE_LABELS } from '@vl6/shared';
import { Badge, EmptyState } from '@vl6/ui';
import { requirePagePermission } from '@/lib/auth/require-permission';
import { ModerateContributionButtons } from '@/modules/archive/components/moderate-contribution-buttons';

function formatDateTime(date: Date): string {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(
    new Date(date),
  );
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(new Date(date));
}

function formatSize(bytes: number | null | undefined): string | null {
  if (!bytes) return null;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

/** Comparação em linguagem humana entre a captura da foto e a data do evento. */
function captureMatchLabel(contribution: ArchiveContribution, event: Event | null): string | null {
  if (!contribution.capturadaEm) return 'Sem data de captura nos metadados da foto.';
  if (!event) return null;
  const captured = new Date(contribution.capturadaEm);
  const eventStart = new Date(event.dataInicio);
  const eventEnd = event.dataFim ? new Date(event.dataFim) : eventStart;
  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  if (captured >= eventStart && captured <= eventEnd) {
    return 'A data/hora da foto cai dentro do horário do evento.';
  }
  if (sameDay(captured, eventStart) || sameDay(captured, eventEnd)) {
    return 'A foto foi tirada no mesmo dia do evento.';
  }
  const diffDays = Math.round(
    Math.abs(captured.getTime() - eventStart.getTime()) / (24 * 60 * 60 * 1000),
  );
  return `Atenção: a foto foi tirada ${diffDays} ${diffDays === 1 ? 'dia' : 'dias'} ${captured < eventStart ? 'antes' : 'depois'} do evento. Confira se é desta sessão.`;
}

export default async function ArchiveContributionsAdminPage() {
  const session = await requirePagePermission('archiveContribution:manage');

  const container = createServerContainer();
  const contributions = await container.useCases.listArchiveContributions.execute(
    session.authContext,
  );

  // Eventos recentes para corrigir o vínculo da foto na curadoria.
  const [concluded, upcoming] = await Promise.all([
    container.repositories.event.listConcluded(session.authContext.tenantId, { limit: 50 }),
    container.repositories.event.listUpcoming(session.authContext.tenantId, new Date(), {
      limit: 20,
    }),
  ]);
  const eventOptions = [...concluded.items, ...upcoming.items]
    .filter((event) => !event.deletedAt)
    .map((event) => ({
      id: event.id,
      label: `${event.titulo} — ${formatDate(event.dataInicio)}`,
    }));

  const rows = await Promise.all(
    contributions.map(async (contribution) => {
      const [member, event] = await Promise.all([
        container.repositories.member.findById(contribution.memberId),
        contribution.eventId
          ? container.repositories.event.findById(contribution.eventId)
          : Promise.resolve(null),
      ]);
      return {
        contribution,
        memberLabel: member?.nomeCompleto ?? '(Irmão removido)',
        event: event && event.tenantId === session.authContext.tenantId ? event : null,
      };
    }),
  );

  const pending = rows.filter((row) => row.contribution.moderacaoStatus === 'pendente');
  const decided = rows.filter((row) => row.contribution.moderacaoStatus !== 'pendente');

  const renderRow = ({ contribution, memberLabel, event }: (typeof rows)[number]) => {
    const size = formatSize(contribution.tamanhoBytes);
    const match = captureMatchLabel(contribution, event);
    const hasGps =
      typeof contribution.latitude === 'number' && typeof contribution.longitude === 'number';
    return (
      <li
        key={contribution.id}
        className="border-border bg-surface flex flex-col gap-4 rounded-[16px] border p-4 sm:flex-row"
      >
        {contribution.arquivoUrl && contribution.tipo === 'fotografia' ? (
          <a href={contribution.arquivoUrl} target="_blank" rel="noreferrer" className="shrink-0">
            {/* Foto enviada pelo Irmão, em curadoria. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={contribution.arquivoUrl}
              alt={`Foto enviada por ${memberLabel}`}
              className="h-40 w-full rounded-lg object-cover sm:w-48"
            />
          </a>
        ) : null}

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-accent text-[10px] font-semibold uppercase tracking-wider">
              {ARCHIVE_CONTRIBUTION_TYPE_LABELS[contribution.tipo]}
            </span>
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
          </div>

          <h3 className="font-display mt-1 font-semibold">
            {event ? event.titulo : contribution.titulo}
          </h3>
          <p className="text-muted mt-1 text-sm leading-6">
            Enviado por <strong>{memberLabel}</strong> em {formatDateTime(contribution.createdAt)}
            {event ? ` · Evento de ${formatDate(event.dataInicio)}` : ' · Sem evento vinculado'}
          </p>
          {contribution.descricao && (
            <p className="text-muted mt-1 text-sm leading-6">{contribution.descricao}</p>
          )}
          {contribution.arquivoUrl && contribution.tipo !== 'fotografia' && (
            <a
              href={contribution.arquivoUrl}
              target="_blank"
              rel="noreferrer"
              className="text-accent mt-1 inline-block text-sm font-medium hover:underline"
            >
              Ver arquivo
            </a>
          )}

          <dl className="text-muted mt-3 grid gap-1 text-sm sm:grid-cols-2">
            {contribution.capturadaEm && (
              <div>
                <dt className="inline font-medium">Foto tirada em: </dt>
                <dd className="inline">{formatDateTime(contribution.capturadaEm)}</dd>
              </div>
            )}
            {contribution.largura && contribution.altura ? (
              <div>
                <dt className="inline font-medium">Dimensões: </dt>
                <dd className="inline">
                  {contribution.largura} × {contribution.altura} px
                </dd>
              </div>
            ) : null}
            {size && (
              <div>
                <dt className="inline font-medium">Tamanho: </dt>
                <dd className="inline">{size}</dd>
              </div>
            )}
            {contribution.arquivoTipo && (
              <div>
                <dt className="inline font-medium">Tipo: </dt>
                <dd className="inline">{contribution.arquivoTipo}</dd>
              </div>
            )}
            {contribution.dispositivo && (
              <div>
                <dt className="inline font-medium">Aparelho: </dt>
                <dd className="inline">{contribution.dispositivo}</dd>
              </div>
            )}
            {hasGps && (
              <div>
                <dt className="inline font-medium">Local da foto: </dt>
                <dd className="inline">
                  <a
                    href={`https://www.google.com/maps?q=${contribution.latitude},${contribution.longitude}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-accent hover:underline"
                  >
                    ver no mapa
                  </a>{' '}
                  (só a Administração vê)
                </dd>
              </div>
            )}
          </dl>
          {match && <p className="mt-2 text-sm font-medium">{match}</p>}
          {contribution.moderacaoStatus === 'rejeitada' && contribution.motivoRejeicao && (
            <p className="mt-2 text-sm text-red-700">
              <strong>Motivo da rejeição:</strong> {contribution.motivoRejeicao}
            </p>
          )}

          {contribution.moderacaoStatus === 'pendente' && (
            <div className="mt-4">
              <ModerateContributionButtons
                contributionId={contribution.id}
                eventId={contribution.eventId ?? null}
                eventOptions={eventOptions}
              />
            </div>
          )}
        </div>
      </li>
    );
  };

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="font-display text-2xl font-semibold">Contribuições dos Irmãos</h1>
        <p className="text-muted max-w-2xl text-sm leading-6">
          Fotos, documentos e relatos enviados pelos Irmãos. Foto de evento aprovada entra direto
          no álbum daquele evento, com o Irmão como autor. Confira os dados da foto — quando o
          celular registra, mostramos data, dimensões, aparelho e local — e corrija o evento se a
          foto for de outra sessão.
        </p>
      </div>

      <section aria-labelledby="pending-contributions-title">
        <h2 id="pending-contributions-title" className="font-display text-lg font-semibold">
          Aguardando curadoria ({pending.length})
        </h2>
        {pending.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="Nada aguardando curadoria"
              description="Quando um Irmão enviar fotos de um evento, elas aparecem aqui para aprovação."
            />
          </div>
        ) : (
          <ul className="mt-4 flex flex-col gap-3">{pending.map(renderRow)}</ul>
        )}
      </section>

      {decided.length > 0 && (
        <section aria-labelledby="decided-contributions-title">
          <h2 id="decided-contributions-title" className="font-display text-lg font-semibold">
            Já decididas ({decided.length})
          </h2>
          <ul className="mt-4 flex flex-col gap-3">{decided.map(renderRow)}</ul>
        </section>
      )}
    </div>
  );
}

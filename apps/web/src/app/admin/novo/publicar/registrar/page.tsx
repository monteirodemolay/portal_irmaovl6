import Link from '@/components/link';
import { notFound } from 'next/navigation';
import { hasPermission, type Event } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { EVENT_KINDS, normalizeEventLocation, type EventKind } from '@vl6/shared';
import { gestaoUi as ui } from '@/components/gestao-ui';
import { requirePagePermission } from '@/lib/auth/require-permission';
import { createWorkspaceEventAction } from '@/modules/agenda/actions/agenda-actions';
import { EventForm } from '@/modules/agenda/components/event-form';
import { EventFormExperience } from '@/modules/agenda/components/event-form-experience';
import { loadEventLocationOptions } from '@/modules/agenda/lib/load-event-locations';
import type { EventTemplate } from '@/modules/agenda/lib/suggest-event-defaults';

export const metadata = { title: 'Registrar sessão ou evento · Gestão VL6' };
export const dynamic = 'force-dynamic';

/** Os mais recentes bastam para repetir rotinas; limita o que vai ao navegador. */
const LIMITE_DE_MODELOS = 300;
const ENDERECO = '/admin/novo/publicar/registrar';

function comoModelo(event: Event): EventTemplate {
  return {
    id: event.id,
    tipo: event.tipo,
    titulo: event.titulo,
    dataInicio: event.dataInicio.toISOString(),
    local: event.local?.trim() ? normalizeEventLocation(event.local) : '',
    traje: event.traje,
    chegadaSugerida: event.chegadaSugerida,
    capacidadeMaxima: event.capacidadeMaxima,
    exigeConfirmacaoPresenca: event.exigeConfirmacaoPresenca,
  };
}

export default async function RegistrarPage({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string; repetir?: string }>;
}) {
  const session = await requirePagePermission('event:create');
  const ctx = session.authContext;
  if (!hasPermission(ctx, 'event:read')) notFound();
  const { tipo, repetir } = await searchParams;
  const c = createServerContainer();
  const [entidades, locais, anteriores, repetido] = await Promise.all([
    c.repositories.paramasonicEntity.listByTenant(ctx.tenantId),
    loadEventLocationOptions(c, ctx),
    c.useCases.listAllEvents.execute(ctx, { limit: LIMITE_DE_MODELOS }).then((p) => p.items),
    repetir ? c.repositories.event.findById(repetir) : null,
  ]);
  const modelo =
    repetido && repetido.tenantId === ctx.tenantId && !repetido.deletedAt ? repetido : undefined;

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
      <header>
        <h1 className="vl6-titulo-tela">Registrar sessão ou evento</h1>
        <p className={`${ui.texto} mt-2`}>
          Só o essencial. O resto pode ser completado depois, na ficha.
        </p>
      </header>
      <div className={ui.cartao}>
        <EventFormExperience
          templates={modelo ? [] : anteriores.map(comoModelo)}
          repetirHref={ENDERECO}
        >
          {modelo ? (
            <p role="status" className={`${ui.texto} rounded-2xl bg-[#fbf7ec] p-4`}>
              Repetindo “{modelo.titulo}”. Confira os dados e escolha a nova data.{' '}
              <Link href={ENDERECO} className="font-bold underline">
                Começar em branco
              </Link>
            </p>
          ) : null}
          <EventForm
            key={modelo?.id ?? 'novo'}
            action={createWorkspaceEventAction}
            modelo={modelo}
            initialType={EVENT_KINDS.includes(tipo as EventKind) ? (tipo as EventKind) : undefined}
            locations={locais}
            paramasonicEntities={entidades.map((e) => ({
              id: e.id,
              label: e.unitNumber ? `${e.shortName} nº ${e.unitNumber}` : e.shortName,
            }))}
          />
        </EventFormExperience>
      </div>
    </div>
  );
}

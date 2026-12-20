import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requirePagePermission } from '@/lib/auth/require-permission';
import { AjudaBotao } from '@/modules/admin/components/ajuda-botao';
import { gestaoUi as ui } from '@/modules/admin/components/gestao-ui';
import {
  EventLocationRow,
  NewEventLocationForm,
} from '@/modules/agenda/components/event-locations-manager';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Locais dos eventos · Gestão VL6' };

/**
 * Lista de Locais dos eventos (decisão de Luís, 19/12/2026): incluir,
 * corrigir nome ou endereço e arquivar. O Templo é o local padrão e não
 * pode ser arquivado. Corrigir o nome vale também para os eventos que já
 * usam o local; arquivar só tira o local da lista do cadastro.
 */
export default async function EventLocationsPage() {
  const session = await requirePagePermission('event:read');
  const ctx = session.authContext;
  const c = createServerContainer();
  const locations = await c.useCases.listEventLocations.execute(ctx, { incluirArquivados: true });
  const canCreate = hasPermission(ctx, 'event:create');
  const canUpdate = hasPermission(ctx, 'event:update');
  const ativos = locations.filter((l) => l.status !== 'archived');
  const arquivados = locations.filter((l) => l.status === 'archived');
  const toOption = (l: (typeof locations)[number]) => ({
    id: l.id,
    nome: l.nome,
    endereco: l.endereco,
    padrao: l.padrao,
  });

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className={ui.rotulo}>Sessão e agenda</p>
          <h1 className={ui.titulo}>Locais dos eventos</h1>
          <p className={`${ui.texto} mt-2 max-w-2xl`}>
            A lista que aparece no campo Local do cadastro de cada evento. O Templo vem escolhido em
            todo evento novo.
          </p>
        </div>
        <AjudaBotao titulo="Como funciona">
          Corrigir o nome de um local muda também os eventos que já usam esse local. Arquivar tira o
          local da lista do cadastro, mas os eventos antigos continuam mostrando o nome dele. Com
          endereço, a página do evento mostra Abrir no mapa.
        </AjudaBotao>
      </header>

      {canCreate && (
        <section className={ui.cartao} aria-labelledby="novo-local">
          <h2 id="novo-local" className={ui.subtitulo}>
            Incluir local
          </h2>
          <div className="mt-4">
            <NewEventLocationForm />
          </div>
        </section>
      )}

      <section className={ui.cartao} aria-labelledby="na-lista">
        <h2 id="na-lista" className={ui.subtitulo}>
          Na lista ({ativos.length})
        </h2>
        <ul className="mt-4 grid gap-3">
          {ativos.map((location) => (
            <EventLocationRow
              key={location.id}
              location={toOption(location)}
              canUpdate={canUpdate}
            />
          ))}
        </ul>
      </section>

      {arquivados.length > 0 && (
        <section className={ui.cartao} aria-labelledby="arquivados">
          <h2 id="arquivados" className={ui.subtitulo}>
            Arquivados ({arquivados.length})
          </h2>
          <p className={`${ui.texto} mt-1`}>
            Fora da lista do cadastro. Os eventos antigos não mudam.
          </p>
          <ul className="mt-4 grid gap-3">
            {arquivados.map((location) => (
              <EventLocationRow
                key={location.id}
                location={toOption(location)}
                canUpdate={canUpdate}
                archived
              />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

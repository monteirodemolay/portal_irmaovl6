import Link from '@/components/layout/context-link';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { EVENT_KIND_LABELS } from '@vl6/shared';
import { CalendarDays, Compass, EmptyState, Image as ImageIcon } from '@vl6/ui';
import { requireSession } from '@/lib/auth/require-session';
import { AcervoPageHeader } from '@/components/member/acervo-page-header';
import { formatArchiveSummaryLabel } from '@/modules/archive/lib/format-archive-summary-label';
import { loadEventArchiveSummary } from '@/modules/archive/lib/load-event-album';
import { editorialHref } from '@/modules/content/lib/palavra-do-veneravel';
import { listarNoticiasPublicadas } from '@/lib/content/noticias-publicadas';

interface TimelineEntry {
  date: Date;
  kindLabel: string;
  titulo: string;
  descricao: string;
  href: string;
  archiveSummaryLabel: string | null;
  relatedNews: { slug: string; titulo: string; dataPublicacao: Date | null }[];
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(new Date(date));
}

function formatPeriod(inicio: Date, fim: Date): string {
  const formatter = new Intl.DateTimeFormat('pt-BR', { year: 'numeric', month: 'short' });
  return `${formatter.format(new Date(inicio))} — ${formatter.format(new Date(fim))}`;
}

export default async function ArchiveTimelinePage() {
  const session = await requireSession();
  const { authContext } = session;
  const container = createServerContainer();

  const canReadBoardTerms = hasPermission(authContext, 'boardTerm:read');
  const canReadEvents = hasPermission(authContext, 'event:read');

  const [terms, eventsPage, newsPage] = await Promise.all([
    canReadBoardTerms
      ? container.repositories.boardTerm.listByTenant(authContext.tenantId)
      : Promise.resolve([]),
    canReadEvents
      ? container.useCases.listAllEvents.execute(authContext, { limit: 200 })
      : Promise.resolve({ items: [], nextCursor: null, hasMore: false }),
    listarNoticiasPublicadas(authContext.tenantId).then((items) => ({ items })),
  ]);

  const now = new Date();

  const termEntries: TimelineEntry[] = terms.map((term) => ({
    date: term.periodoInicio,
    kindLabel: 'Gestão',
    titulo: term.nome,
    descricao: formatPeriod(term.periodoInicio, term.periodoFim),
    href: `/acervo/gestoes/${term.id}`,
    archiveSummaryLabel: null,
    relatedNews: [],
  }));

  // A Linha do Tempo representa fatos históricos, não datas editoriais.
  // Eventos legados sem o campo explícito continuam visíveis; somente
  // `exibirNaLinhaDoTempo === false` os retira da cronologia.
  const pastEvents = eventsPage.items
    .filter((event) => new Date(event.dataFim ?? event.dataInicio) < now)
    .filter((event) => event.exibirNaLinhaDoTempo !== false);

  const archiveSummaries = await Promise.all(
    pastEvents.map((event) => loadEventArchiveSummary(container, authContext.tenantId, event.id)),
  );

  const eventEntries: TimelineEntry[] = pastEvents.map((event, index) => {
    const summary = archiveSummaries[index];
    return {
      date: event.dataInicio,
      kindLabel: EVENT_KIND_LABELS[event.tipo],
      titulo: event.titulo,
      descricao: event.local,
      href: summary ? `/acervo/eventos/${event.id}` : `/eventos/${event.id}`,
      archiveSummaryLabel: summary ? formatArchiveSummaryLabel(summary) : null,
      relatedNews: newsPage.items
        .filter((news) => news.eventId === event.id)
        .map((news) => ({
          slug: news.slug,
          titulo: news.titulo,
          dataPublicacao: news.dataPublicacao,
        })),
    };
  });

  // Notícias sem Acontecimento continuam disponíveis em Notícias, pesquisa
  // integrada e memória editorial, mas não viram fatos cronológicos por sua
  // data de publicação. Assim a Linha do Tempo preserva a data real do fato.
  const entries = [...termEntries, ...eventEntries].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );

  const entriesByYear = new Map<number, TimelineEntry[]>();
  for (const entry of entries) {
    const year = new Date(entry.date).getFullYear();
    const group = entriesByYear.get(year) ?? [];
    group.push(entry);
    entriesByYear.set(year, group);
  }

  return (
    <div className="flex flex-col gap-6">
      <AcervoPageHeader
        title="Linha do Tempo"
        description="Gestões e acontecimentos já realizados, organizados pela data real em que ocorreram. Notícias relacionadas aparecem dentro do respectivo acontecimento."
        backHref="/acervo"
      />

      {entries.length === 0 ? (
        <EmptyState
          icon={<Compass size={22} />}
          title="Nenhum registro histórico ainda"
          description="Gestões e acontecimentos passados aparecerão aqui conforme forem cadastrados."
        />
      ) : (
        <div className="flex flex-col gap-8">
          {[...entriesByYear.entries()].map(([year, yearEntries]) => (
            <section key={year} aria-labelledby={`year-${year}`}>
              <h2 id={`year-${year}`} className="text-accent font-display text-xl font-semibold">
                {year}
              </h2>
              <ol className="border-border mt-3 flex flex-col gap-3 border-l pl-5">
                {yearEntries.map((entry, index) => (
                  <li key={`${entry.href}-${index}`} className="relative">
                    <span className="bg-accent absolute -left-[23px] top-1.5 h-2 w-2 rounded-full" />
                    <Link href={entry.href} className="group">
                      <div className="text-accent flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider">
                        <CalendarDays size={12} />
                        {entry.kindLabel} · {formatDate(entry.date)}
                      </div>
                      <p className="font-display group-hover:text-accent mt-1 font-semibold transition-colors">
                        {entry.titulo}
                      </p>
                      <p className="text-muted text-xs">{entry.descricao}</p>
                      {entry.archiveSummaryLabel && (
                        <p className="text-accent mt-1 inline-flex items-center gap-1.5 text-xs font-medium">
                          <ImageIcon size={12} />
                          {entry.archiveSummaryLabel}
                        </p>
                      )}
                    </Link>
                    {entry.relatedNews.length > 0 && (
                      <div className="border-border ml-1 mt-3 border-l pl-4">
                        <p className="text-muted mb-2 text-[10px] font-semibold uppercase tracking-wider">
                          Notícias relacionadas a este acontecimento
                        </p>
                        <div className="flex flex-col gap-2">
                          {entry.relatedNews.map((news) => (
                            <Link
                              key={news.slug}
                              href={editorialHref(news)}
                              className="group block"
                            >
                              <span className="font-display group-hover:text-accent text-sm font-semibold">
                                {news.titulo}
                              </span>
                              {news.dataPublicacao && (
                                <span className="text-muted mt-0.5 block text-[11px]">
                                  Publicada em {formatDate(news.dataPublicacao)}
                                </span>
                              )}
                            </Link>
                          ))}
                        </div>
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

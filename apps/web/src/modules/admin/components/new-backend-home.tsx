'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowUpRight, CalendarDays, LayoutDashboard, Search } from '@vl6/ui';
import { AUDIT_ACTION_LABELS } from '@/lib/audit/audit-action-label';
import type { DashboardOverviewData } from '../lib/dashboard-overview-model';
import {
  intentionForAdminTool,
  NEW_BACKEND_INTENTIONS,
  type NewBackendIntention,
} from '../lib/new-backend-intentions';
import type { AdminTool } from '../lib/admin-tool-directory';
import { MEMBER_PORTAL_MODULES } from '../lib/member-portal-modules';
import { PublishEventTest } from './publish-event-test';
import type { PermissionKey } from '@vl6/shared';

type ToolCard = Pick<AdminTool, 'href' | 'label' | 'description' | 'area' | 'tier'>;

const panel = 'border-border bg-surface rounded-2xl border shadow-sm';
const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
const number = (value: number | null) =>
  value === null ? '-' : new Intl.NumberFormat('pt-BR').format(value);
const dateTime = (at: string) =>
  new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(at));

export function NewBackendHome({
  data,
  tools,
  canPublishPalavra,
  permissions,
  unreadNotifications,
  isActiveMember,
  canCreateEvent,
}: {
  data: DashboardOverviewData;
  tools: ToolCard[];
  canPublishPalavra: boolean;
  permissions: readonly PermissionKey[];
  unreadNotifications: number;
  isActiveMember: boolean;
  canCreateEvent: boolean;
}) {
  const [intention, setIntention] = useState<NewBackendIntention>('hoje');
  const [query, setQuery] = useState('');
  const term = normalize(query.trim());

  const visibleTools = useMemo(
    () =>
      tools.filter((tool) => {
        const matchesIntention =
          intention === 'hoje' || intentionForAdminTool(tool as AdminTool) === intention;
        const matchesQuery =
          !term ||
          normalize(
            `${tool.label === 'Moderação de comentários' ? 'Comentários livres · apagar depois' : tool.label} ${tool.description ?? ''}`,
          ).includes(term);
        return matchesIntention && matchesQuery;
      }),
    [intention, term, tools],
  );
  const visibleTasks = data.tasks.filter(
    (task) => !term || normalize(`${task.label} ${task.detail}`).includes(term),
  );
  const visibleAgenda = data.agenda.filter(
    (event) => !term || normalize(event.title).includes(term),
  );
  const pending = data.tasks.reduce((sum, task) => sum + (task.count ?? 0), 0);
  const allowed = new Set(tools.map((tool) => tool.href));
  const memberModules = MEMBER_PORTAL_MODULES.filter(
    (item) => item.label !== 'Paramaçônicas',
  ).filter((item) => {
    if (item.activeMemberOnly && !isActiveMember) return false;
    if (item.permission && !permissions.includes(item.permission)) return false;
    if (item.anyPermissions && !item.anyPermissions.some((p) => permissions.includes(p)))
      return false;
    return (
      !term ||
      normalize(`${item.label} ${item.description} ${item.subpages.join(' ')}`).includes(term)
    );
  });

  return (
    <div className="space-y-6">
      <header className="border-primary/15 bg-primary overflow-hidden rounded-3xl border text-white shadow-sm">
        <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <p className="text-accent text-xs font-semibold uppercase tracking-[0.22em]">
              Gestão VL6 · balcão de tarefas em teste
            </p>
            <h1 className="font-display mt-2 text-3xl font-semibold sm:text-4xl">
              O que você quer fazer?
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/80">
              Busque, publique pelo Evento ou escolha um verbo. Portal do Irmão vira Mesa do Irmão
              por importância, sem menu lateral. Nada foi retirado.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded-2xl bg-white/10 px-5 py-4">
              <strong className="font-display block text-3xl">{number(pending)}</strong>
              <span className="text-xs text-white/75">itens na fila</span>
            </div>
            <div className="rounded-2xl bg-white/10 px-5 py-4">
              <strong className="font-display block text-3xl">{tools.length}</strong>
              <span className="text-xs text-white/75">tarefas ao seu alcance</span>
            </div>
          </div>
        </div>
        <div className="border-t border-white/15 bg-black/10 px-6 py-4 sm:px-8">
          <label className="flex min-h-12 items-center gap-3 rounded-2xl bg-white px-4 text-slate-900">
            <Search size={19} aria-hidden="true" className="shrink-0 text-slate-500" />
            <span className="sr-only">Buscar tarefa, pendência ou acontecimento</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar tarefa, pendência ou acontecimento"
              className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-slate-500"
            />
          </label>
        </div>
      </header>

      <PublishEventTest canCreate={canCreateEvent} />
      <nav aria-label="Verbos da Gestão VL6" className="flex gap-2 overflow-x-auto pb-1">
        {NEW_BACKEND_INTENTIONS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setIntention(item.key)}
            aria-pressed={intention === item.key}
            className={`min-h-11 shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
              intention === item.key
                ? 'border-primary bg-primary text-white'
                : 'border-border bg-surface hover:border-accent'
            }`}
          >
            {item.title}
          </button>
        ))}
      </nav>

      <section aria-labelledby="acoes-rapidas">
        <h2 id="acoes-rapidas" className="font-display text-xl font-semibold">
          Ações rápidas
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {allowed.has('/admin/publicar') && (
            <Link href="/admin/publicar/agora" className={`${panel} hover:border-accent block p-5`}>
              <strong>Publicar agora</strong>
              <span className="text-muted mt-1 block text-sm">Assistente guiado já existente.</span>
            </Link>
          )}
          {canPublishPalavra && (
            <Link
              href="/palavra-do-veneravel/publicar"
              className={`${panel} hover:border-accent block p-5`}
            >
              <strong>Publicar a Palavra</strong>
              <span className="text-muted mt-1 block text-sm">
                Portal interno e site público, como hoje.
              </span>
            </Link>
          )}
          {allowed.has('/admin/publicacoes') && (
            <Link href="/admin/publicacoes" className={`${panel} hover:border-accent block p-5`}>
              <strong>Ver publicações</strong>
              <span className="text-muted mt-1 block text-sm">
                Acontecimentos, avisos e notícias em uma lista.
              </span>
            </Link>
          )}
          <a
            href="https://www.vl6.com.br/"
            target="_blank"
            rel="noreferrer"
            className={`${panel} hover:border-accent block p-5`}
          >
            <strong>Conferir o site público</strong>
            <span className="text-muted mt-1 block text-sm">Prévia real em www.vl6.com.br.</span>
          </a>
        </div>
      </section>

      {(intention === 'hoje' || term) && (
        <div className="grid gap-6 xl:grid-cols-2">
          <section className={`${panel} p-5 sm:p-6`} aria-labelledby="fila-atencao">
            <p className="text-accent text-xs font-semibold uppercase tracking-widest">Hoje</p>
            <h2 id="fila-atencao" className="font-display mt-1 text-xl font-semibold">
              O que precisa de atenção
            </h2>
            <div className="mt-4 space-y-3">
              {visibleTasks.length ? (
                visibleTasks.map((task) => (
                  <Link
                    key={`${task.href}-${task.label}`}
                    href={task.href}
                    className="border-border hover:border-accent flex items-start gap-3 rounded-xl border p-3"
                  >
                    <span className="bg-accent/10 text-accent min-w-10 rounded-lg px-2 py-1.5 text-center text-sm font-semibold">
                      {number(task.count)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <strong className="block text-sm">{task.label}</strong>
                      <span className="text-muted mt-1 block text-xs leading-relaxed">
                        {task.detail}
                      </span>
                    </span>
                    <ArrowUpRight size={15} aria-hidden="true" className="mt-1 shrink-0" />
                  </Link>
                ))
              ) : (
                <p className="text-muted text-sm">
                  Nenhuma pendência nesta consulta. A fila usa os dados reais do Portal.
                </p>
              )}
            </div>
          </section>

          <section className={`${panel} p-5 sm:p-6`} aria-labelledby="agenda-proxima">
            <p className="text-accent flex items-center gap-2 text-xs font-semibold uppercase tracking-widest">
              <CalendarDays size={15} aria-hidden="true" /> Agenda
            </p>
            <h2 id="agenda-proxima" className="font-display mt-1 text-xl font-semibold">
              Próximos acontecimentos
            </h2>
            <div className="mt-4 space-y-3">
              {visibleAgenda.length ? (
                visibleAgenda.map((event) => (
                  <Link
                    key={event.id}
                    href={event.href}
                    className="border-border hover:border-accent block rounded-xl border p-4"
                  >
                    <time dateTime={event.at} className="text-accent text-xs font-semibold">
                      {dateTime(event.at)}
                    </time>
                    <strong className="mt-1 block text-sm">{event.title}</strong>
                  </Link>
                ))
              ) : (
                <p className="text-muted text-sm">Nenhum acontecimento futuro nesta consulta.</p>
              )}
            </div>
            {allowed.has('/admin/conteudo/agenda') && (
              <Link
                href="/admin/conteudo/agenda"
                className="text-accent mt-4 inline-block text-sm font-semibold underline"
              >
                Abrir calendário e presença
              </Link>
            )}
          </section>
        </div>
      )}

      {data.priority.length > 0 && intention === 'hoje' && !term && (
        <section aria-labelledby="panorama">
          <h2 id="panorama" className="font-display text-xl font-semibold">
            Panorama da Loja
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {data.priority.map((metric) => (
              <Link
                key={metric.key}
                href={metric.href}
                className={`${panel} hover:border-accent block p-5`}
              >
                <span className="text-muted text-xs font-medium uppercase tracking-wide">
                  {metric.label}
                </span>
                <strong className="font-display mt-2 block text-3xl">{number(metric.value)}</strong>
                <span className="text-muted mt-2 block text-xs leading-relaxed">
                  {metric.detail}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="portal-fechado">
        <p className="text-accent text-xs font-semibold uppercase tracking-widest">
          Portal do Irmão · Mesa do Irmão
        </p>
        <h2 id="portal-fechado" className="font-display mt-1 text-xl font-semibold">
          Por importância, sem menu lateral
        </h2>
        <p className="text-muted mt-1 text-sm">
          Próxima sessão, pendências importantes, Palavra, Biblioteca e Memória e Formação primeiro.
          Paramaçônicas fora desta organização, sem apagar dados. Notificações só importantes e
          configuráveis no desenho.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {memberModules.map((item) => {
            const external = item.href.startsWith('http');
            const content = (
              <>
                <span className="flex items-start justify-between gap-3">
                  <strong>{item.label}</strong>
                  {item.label === 'Notificações' && unreadNotifications > 0 ? (
                    <span className="bg-accent text-primary-dark rounded-full px-2 py-0.5 text-xs font-bold">
                      {unreadNotifications}
                    </span>
                  ) : (
                    <ArrowUpRight size={16} aria-hidden="true" className="text-muted shrink-0" />
                  )}
                </span>
                <span className="text-muted mt-2 block text-sm leading-relaxed">
                  {item.description}
                </span>
                {item.subpages.length > 0 && (
                  <span className="mt-3 block text-xs leading-relaxed">
                    {item.subpages.join(' · ')}
                  </span>
                )}
                <span className="text-muted mt-3 block text-xs leading-relaxed">
                  Alimentado por: {item.feedsFrom}
                </span>
                <span className="text-accent mt-3 block text-xs font-semibold uppercase tracking-wide">
                  {item.destination}
                </span>
              </>
            );
            return external ? (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noreferrer"
                className={`${panel} hover:border-accent block p-5`}
              >
                {content}
              </a>
            ) : (
              <Link
                key={item.label}
                href={item.href}
                className={`${panel} hover:border-accent block p-5`}
              >
                {content}
              </Link>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="tarefas">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-accent text-xs font-semibold uppercase tracking-widest">
              {NEW_BACKEND_INTENTIONS.find((item) => item.key === intention)?.title}
            </p>
            <h2 id="tarefas" className="font-display mt-1 text-xl font-semibold">
              {intention === 'hoje' ? 'Todas as tarefas existentes' : 'Tarefas desta intenção'}
            </h2>
            <p className="text-muted mt-1 text-sm">
              {NEW_BACKEND_INTENTIONS.find((item) => item.key === intention)?.description}
            </p>
          </div>
          <span className="text-muted text-sm">{visibleTools.length} destino(s)</span>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {visibleTools.map((tool) => (
            <Link
              key={tool.href}
              href={tool.href}
              className={`${panel} hover:border-accent group block p-5`}
            >
              <span className="flex items-start justify-between gap-3">
                <strong>
                  {tool.label === 'Moderação de comentários'
                    ? 'Comentários livres · apagar depois'
                    : tool.label}
                </strong>
                <ArrowUpRight size={16} aria-hidden="true" className="text-muted shrink-0" />
              </span>
              <span className="text-muted mt-2 block text-sm leading-relaxed">
                {tool.description ?? 'Abrir a tela existente.'}
              </span>
              <span className="text-accent mt-4 block text-xs font-semibold uppercase tracking-wide">
                {
                  NEW_BACKEND_INTENTIONS.find(
                    (item) => item.key === intentionForAdminTool(tool as AdminTool),
                  )?.title
                }
                {tool.tier === 'avancado' ? ' · uso eventual' : ''}
              </span>
            </Link>
          ))}
        </div>
        {!visibleTools.length && (
          <p className={`${panel} text-muted mt-4 p-5 text-sm`}>
            Nenhuma tarefa encontrada. Limpe a busca ou escolha outra intenção.
          </p>
        )}
      </section>

      <section className={`${panel} p-5 sm:p-6`} aria-labelledby="movimentacao">
        <p className="text-accent flex items-center gap-2 text-xs font-semibold uppercase tracking-widest">
          <LayoutDashboard size={15} aria-hidden="true" /> Auditoria existente
        </p>
        <h2 id="movimentacao" className="font-display mt-1 text-xl font-semibold">
          Movimentação recente
        </h2>
        {data.audit.state === 'ready' && data.audit.items.length ? (
          <ul className="divide-border mt-4 divide-y">
            {data.audit.items.slice(0, 8).map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-baseline justify-between gap-2 py-3 text-sm"
              >
                <span>
                  <strong>
                    {AUDIT_ACTION_LABELS[item.action as keyof typeof AUDIT_ACTION_LABELS] ??
                      item.action}
                  </strong>{' '}
                  · {item.entity} · {item.actor}
                </span>
                <time dateTime={item.at} className="text-muted text-xs">
                  {dateTime(item.at)}
                </time>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted mt-3 text-sm">
            {data.audit.state === 'forbidden'
              ? 'Seu perfil não consulta a auditoria. Nenhum acesso novo foi aberto.'
              : 'Sem movimentação consolidada nesta consulta.'}
          </p>
        )}
        {allowed.has('/admin/configuracoes/auditoria') && (
          <Link
            href="/admin/configuracoes/auditoria"
            className="text-accent mt-4 inline-block text-sm font-semibold underline"
          >
            Abrir auditoria completa
          </Link>
        )}
      </section>

      {data.failures.length > 0 && (
        <p role="alert" className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">
          Algumas consultas não responderam agora: {data.failures.join(', ')}. Os demais dados
          continuam válidos e nenhum valor ausente foi tratado como zero.
        </p>
      )}
    </div>
  );
}

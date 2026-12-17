'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  ArrowUpRight,
  Award,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  CalendarDays,
  Compass,
  GraduationCap,
  Handshake,
  Heart,
  History,
  Images,
  Landmark,
  LayoutDashboard,
  Library,
  Link2,
  Mail,
  Megaphone,
  Share2,
  Newspaper,
  NotebookText,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  UserCircle,
  Users,
} from '@vl6/ui';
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

const panel =
  'border-border bg-surface rounded-3xl border shadow-[0_14px_36px_rgba(19,35,79,0.08)]';
const iconBadge =
  'bg-primary text-accent ring-accent/30 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ring-1';
const BRASAO_URL =
  'https://static.wixstatic.com/media/fda302_c9050d7319d847b5a58c309b3bd08502~mv2.webp';

type ProfileSummary = {
  id: string;
  nomeCompleto: string;
  fotoUrl: string | null;
  grau: string;
  profissao: string | null;
  empresa: string | null;
} | null;
type GovernanceSummary = {
  termId: string;
  termName: string;
  veneravelName: string | null;
  veneravelPhotoUrl: string | null;
} | null;

function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}
function moduleIcon(label: string) {
  if (label.includes('Agenda')) return CalendarDays;
  if (label.includes('Notifica')) return Bell;
  if (label.includes('Palavra')) return NotebookText;
  if (label.includes('Notícia')) return Newspaper;
  if (label.includes('Acervo')) return Archive;
  if (label.includes('Conhecimento')) return GraduationCap;
  if (label.includes('Links')) return Link2;
  if (label.includes('cartas')) return Mail;
  if (label.includes('Configura')) return Settings;
  if (label.includes('Irmãos')) return Users;
  if (label.includes('site')) return Landmark;
  return Sparkles;
}
function toolIcon(tool: ToolCard) {
  const text = normalize(`${tool.label} ${tool.description ?? ''} ${tool.href}`);
  if (/biblioteca|livro|emprestimo|estante|qr/.test(text)) return Library;
  if (/conhecimento|formacao|curso/.test(text)) return GraduationCap;
  if (/acervo|documento|fotografia|colecao|exposicao|memoria/.test(text)) return Archive;
  if (/honraria|medalha|condecoracao/.test(text)) return Award;
  if (/negocio|empresa/.test(text)) return Briefcase;
  if (/irmao|pessoa|acesso|permissao/.test(text)) return Users;
  if (/gestao|loja|central/.test(text)) return Landmark;
  if (/agenda|calendario|presenca|sessao|acontecimento/.test(text)) return CalendarDays;
  if (/palavra|publica|noticia|comunicacao|aviso|notificacao|comentario/.test(text))
    return Megaphone;
  if (/cripta|carta|cerimonia|projetor/.test(text)) return Mail;
  if (/auditoria|termo|privacidade|manutencao|configuracao|integracao/.test(text))
    return ShieldCheck;
  if (/link|modelo|arte|frase/.test(text)) return Sparkles;
  return LayoutDashboard;
}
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
  profile,
  governance,
}: {
  data: DashboardOverviewData;
  tools: ToolCard[];
  canPublishPalavra: boolean;
  permissions: readonly PermissionKey[];
  unreadNotifications: number;
  isActiveMember: boolean;
  canCreateEvent: boolean;
  profile: ProfileSummary;
  governance: GovernanceSummary;
}) {
  const [intention, setIntention] = useState<NewBackendIntention>('hoje');
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<
    { id: string; kind: string; title: string; detail?: string; href: string }[]
  >([]);
  const [searching, setSearching] = useState(false);
  const [viewAs, setViewAs] = useState<'visitante' | 'irmao'>('irmao');
  // Entrada única: busca real no cadastro atual, com permissão e grau no servidor.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setHits([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/admin/search?q=${encodeURIComponent(q)}`, { signal: controller.signal })
        .then((res) => (res.ok ? res.json() : { hits: [] }))
        .then((json) => setHits(Array.isArray(json.hits) ? json.hits : []))
        .catch(() => {})
        .finally(() => setSearching(false));
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);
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
    <div className="min-w-0 max-w-full space-y-6 overflow-x-clip">
      <header className="border-primary/15 bg-primary relative overflow-hidden rounded-[2rem] border text-white shadow-lg">
        <div className="bg-accent/20 pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full blur-3xl" />
        <div className="relative grid gap-6 p-5 sm:p-8 xl:grid-cols-[1.15fr_.85fr] xl:items-stretch">
          <div className="flex min-w-0 flex-col justify-between gap-6">
            <div>
              <div className="flex items-center gap-3">
                <img
                  src={BRASAO_URL}
                  alt="Brasão da Verdadeira Luz nº 06"
                  className="h-14 w-14 shrink-0 object-contain"
                />
                <div className="min-w-0">
                  <p className="text-accent text-[11px] font-bold uppercase tracking-[0.22em]">
                    Portal do Irmão · Gestão VL6
                  </p>
                  <p className="font-display text-lg leading-tight">Verdadeira Luz nº 06</p>
                </div>
              </div>
              <h1 className="font-display mt-5 break-words text-4xl font-semibold leading-[1.05] sm:text-5xl">
                {profile ? `Ir∴ ${profile.nomeCompleto.split(' ')[0]}` : 'O que você quer fazer?'}
              </h1>
              <p className="mt-3 max-w-2xl text-base leading-relaxed text-white/85">
                “Fortalecendo Laços, Construindo o Futuro”. Seu perfil, sua história, seus vínculos
                e as tarefas da Loja em cards claros, sem emaranhado.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center sm:gap-3">
              <div className="rounded-2xl bg-white/10 px-2 py-4 sm:px-3 ring-1 ring-white/10">
                <strong className="font-display block text-3xl">{number(pending)}</strong>
                <span className="text-xs text-white/75">na fila de atenção</span>
              </div>
              <div className="rounded-2xl bg-white/10 px-2 py-4 sm:px-3 ring-1 ring-white/10">
                <strong className="font-display block text-3xl">{unreadNotifications}</strong>
                <span className="text-xs text-white/75">avisos não lidos</span>
              </div>
              <div className="rounded-2xl bg-white/10 px-2 py-4 sm:px-3 ring-1 ring-white/10">
                <strong className="font-display block text-3xl">{tools.length}</strong>
                <span className="text-xs text-white/75">tarefas ao alcance</span>
              </div>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-1">
            {profile ? (
              <section
                className="rounded-3xl bg-white/10 p-5 ring-1 ring-white/15 backdrop-blur"
                aria-label="Meu perfil"
              >
                <div className="flex items-start gap-4">
                  {profile.fotoUrl ? (
                    <img
                      src={profile.fotoUrl}
                      alt={`Foto de ${profile.nomeCompleto}`}
                      className="ring-accent h-24 w-24 shrink-0 rounded-full object-cover object-top ring-2"
                    />
                  ) : (
                    <span className="bg-accent text-primary font-display flex h-24 w-24 shrink-0 items-center justify-center rounded-full text-3xl font-bold">
                      {initials(profile.nomeCompleto)}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-accent text-[11px] font-bold uppercase tracking-[0.18em]">
                      Meu perfil
                    </p>
                    <h2 className="font-display mt-1 break-words text-2xl font-semibold leading-tight">
                      {profile.nomeCompleto}
                    </h2>
                    <p className="mt-1 flex items-center gap-2 text-sm text-white/80">
                      <Compass size={16} aria-hidden="true" />
                      {profile.grau}
                    </p>
                    {(profile.profissao || profile.empresa) && (
                      <p className="mt-1 break-words text-sm text-white/70">
                        {[profile.profissao, profile.empresa].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </div>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-2">
                  <Link
                    href={`/irmaos/${profile.id}`}
                    className="bg-accent text-primary-dark flex min-h-11 items-center justify-center gap-2 rounded-full px-3 text-sm font-extrabold"
                  >
                    <UserCircle size={17} />
                    Ver perfil
                  </Link>
                  <Link
                    href="/irmaos/meu-espaco#empresa"
                    className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-white/10 px-3 text-sm font-bold ring-1 ring-white/20"
                  >
                    <Building2 size={17} />
                    Minha empresa
                  </Link>
                  <Link
                    href="/irmaos/meu-espaco#pessoal"
                    className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-white/10 px-3 text-sm font-bold ring-1 ring-white/20"
                  >
                    <Share2 size={17} />
                    Meus vínculos
                  </Link>
                  <Link
                    href="/irmaos/galeria-de-honra"
                    className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-white/10 px-3 text-sm font-bold ring-1 ring-white/20"
                  >
                    <Award size={17} />
                    Honrarias
                  </Link>
                </div>
              </section>
            ) : (
              <section className="rounded-3xl bg-white/10 p-5 ring-1 ring-white/15">
                <p className="text-accent text-xs font-bold uppercase tracking-widest">
                  Meu perfil
                </p>
                <p className="mt-2 text-sm text-white/80">
                  Conta ainda sem vínculo com cadastro de Irmão. As tarefas da Gestão continuam ao
                  seu alcance.
                </p>
              </section>
            )}
            {governance && (
              <section
                className="rounded-3xl bg-white/10 p-5 ring-1 ring-white/15 backdrop-blur"
                aria-label="Gestão vigente"
              >
                <div className="flex items-center gap-4">
                  {governance.veneravelPhotoUrl ? (
                    <img
                      src={governance.veneravelPhotoUrl}
                      alt={governance.veneravelName ? `Foto de ${governance.veneravelName}` : ''}
                      className="ring-accent h-20 w-20 shrink-0 rounded-full object-cover object-top ring-2"
                    />
                  ) : (
                    <span className={iconBadge}>
                      <Landmark size={28} />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-accent text-[11px] font-bold uppercase tracking-[0.18em]">
                      {governance.termName}
                    </p>
                    <p className="mt-1 text-[11px] font-bold uppercase tracking-wide text-white/70">
                      Venerável Mestre
                    </p>
                    <h2 className="font-display break-words text-2xl font-semibold leading-tight">
                      {governance.veneravelName ?? 'Gestão vigente'}
                    </h2>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link
                    href={`/acervo/gestoes/${governance.termId}`}
                    className="bg-accent text-primary-dark inline-flex min-h-11 items-center rounded-full px-4 text-sm font-extrabold"
                  >
                    Ver Gestão
                  </Link>
                  {canPublishPalavra && (
                    <Link
                      href="/palavra-do-veneravel/publicar"
                      className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white/10 px-4 text-sm font-bold ring-1 ring-white/20"
                    >
                      <NotebookText size={17} />
                      Publicar a Palavra
                    </Link>
                  )}
                </div>
              </section>
            )}
          </div>
        </div>
        <div className="relative border-t border-white/15 bg-black/10 px-5 py-4 sm:px-8">
          <label className="flex min-h-14 items-center gap-3 rounded-2xl bg-white px-4 text-slate-900 shadow-sm">
            <Search size={20} aria-hidden="true" className="shrink-0 text-slate-500" />
            <span className="sr-only">
              Buscar Irmão, empresa, livro, tarefa, pendência ou acontecimento
            </span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="O que você quer fazer? Irmão, Evento, livro, documento, curso ou tarefa"
              className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-slate-500"
            />
          </label>
          {query.trim().length >= 2 && (
            <div className="mt-3 rounded-2xl bg-white p-3 text-slate-900 shadow-sm" role="status">
              {searching && <p className="px-2 py-1 text-sm text-slate-500">Buscando…</p>}
              {!searching && hits.length === 0 && (
                <p className="px-2 py-1 text-sm text-slate-500">
                  Nada encontrado no cadastro. Tente outro nome ou use os cartões abaixo.
                </p>
              )}
              <ul className="divide-y divide-slate-100">
                {hits.map((hit) => (
                  <li key={hit.id}>
                    <Link
                      href={hit.href}
                      className="flex min-h-12 items-center gap-3 rounded-xl px-2 py-2 hover:bg-[#f7f4ec]"
                    >
                      <span className="shrink-0 rounded-full bg-[#13234f] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-[#d8b45a]">
                        {hit.kind}
                      </span>
                      <span className="min-w-0">
                        <strong className="block truncate text-sm">{hit.title}</strong>
                        {hit.detail && (
                          <span className="block truncate text-xs text-slate-500">{hit.detail}</span>
                        )}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="text-white/70">Como fica no Site VL6:</span>
            {(
              [
                ['visitante', 'Visitante vê o público'],
                ['irmao', 'Irmão logado vê a camada fechada'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setViewAs(key)}
                aria-pressed={viewAs === key}
                className={`min-h-10 rounded-full px-3 ${viewAs === key ? 'bg-accent text-primary-dark' : 'bg-white/10 text-white ring-1 ring-white/20'}`}
              >
                {label}
              </button>
            ))}
            <span className="font-medium text-white/70">
              {viewAs === 'visitante'
                ? 'Palavra, Notícias, Gestão, História e Contato. Nada sensível sem login.'
                : 'Mesmo visual do Site, com perfil, agenda, avisos, Biblioteca, Conhecimento por grau, cartas e Gestão por permissão.'}
            </span>
          </div>
        </div>
      </header>

      <section aria-labelledby="vinculos-memoria">
        <p className="text-accent text-xs font-bold uppercase tracking-[0.18em]">
          Portal do Irmão vinculado
        </p>
        <h2 id="vinculos-memoria" className="font-display mt-1 text-2xl font-semibold">
          História, vínculos e possibilidades
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              href: profile ? `/irmaos/${profile.id}` : '/irmaos',
              icon: UserCircle,
              title: 'Meu Perfil e Caminho na Loja',
              text: 'Apresentação, dados cadastrais, registros maçônicos, cargos, vínculos paramaçônicos, Irmãos Gêmeos e trajetória.',
            },
            {
              href: '/irmaos/meu-espaco#empresa',
              icon: Briefcase,
              title: 'Meus Negócios',
              text: 'Cadastrar, editar e remover ao sair. Mostrar o que vende, o que faz e possibilidades de negócio.',
            },
            {
              href: '/irmaos?tipo=negocios',
              icon: Handshake,
              title: 'Negócios dos Irmãos',
              text: 'Empresas, serviços e colegas na mesma corporação, sem cadastro duplicado.',
            },
            {
              href: '/acervo/constelacao',
              icon: Share2,
              title: 'Família, Legado e Constelação',
              text: 'Pai, família, Gestão, cargo, empresa, eventos e vínculos já cadastrados, sem inventar relação.',
            },
            {
              href: '/irmaos/galeria-de-honra',
              icon: Award,
              title: 'Honrarias',
              text: 'Medalhas, comendas, diplomas e distinções da trajetória.',
            },
            {
              href: '/acervo/pessoas',
              icon: Heart,
              title: 'In Memoriam',
              text: 'Irmãos falecidos, família, Gestões, honrarias, trajetória e legado.',
            },
            {
              href: '/acervo/biblioteca',
              icon: Library,
              title: 'Biblioteca da Loja',
              text: 'Física e virtual, visível: buscar, pedir empréstimo, prazo e devolução.',
            },
            {
              href: '/configuracoes#perfil-diretorio',
              icon: ShieldCheck,
              title: 'Privacidade e visibilidade',
              text: 'Você decide o que aparece. Contato e redes só dentro da permissão escolhida.',
            },
            {
              href: profile ? `/irmaos/${profile.id}#acervo` : '/acervo/constelacao',
              icon: Images,
              title: 'Fotografias e Caminho na Loja',
              text: 'Fotos do Acervo, cargos, funções, registros maçônicos e trajetória.',
            },
            {
              href: '/conhecimento',
              icon: BookOpen,
              title: 'Memória e Formação',
              text: 'Acervo e Conhecimento por grau, com entradas claras e busca única.',
            },
            {
              href: '/agenda',
              icon: CalendarDays,
              title: 'Minha Agenda',
              text: 'Sessões e Eventos vinculados, presença e próximos compromissos.',
            },
            {
              href: '/avisos',
              icon: Bell,
              title: 'Avisos importantes',
              text: 'Só o importante chama. O restante fica silencioso, sem repetição.',
            },
            {
              href: '/biblioteca',
              icon: Library,
              title: 'Meus empréstimos',
              text: 'Livro por título ou autor, prazo, devolução e pedido em um caminho.',
            },
            {
              href: '/cripta',
              icon: Mail,
              title: 'Minhas cartas',
              text: 'Cartas e Cripta no seu perfil, dentro da permissão de cada Irmão.',
            },
            {
              href: '/configuracoes',
              icon: Settings,
              title: 'Notificações do meu jeito',
              text: 'Escolha o que é importante para você. Sem aviso repetido.',
            },
          ].map((item) => (
            <Link
              key={item.title}
              href={item.href}
              className={`${panel} hover:border-accent group block p-5 transition hover:-translate-y-0.5`}
            >
              <span className={iconBadge}>
                <item.icon size={25} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <strong className="font-display mt-4 block break-words text-xl leading-tight">
                {item.title}
              </strong>
              <span className="text-muted mt-2 block text-sm leading-relaxed">{item.text}</span>
              <span className="text-accent mt-4 flex items-center gap-1 text-sm font-bold">
                Abrir <ArrowUpRight size={16} />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <div id="evento" className="scroll-mt-36">
        <PublishEventTest canCreate={canCreateEvent} />
      </div>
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
              <span className={iconBadge}>
                <Megaphone size={24} />
              </span>
              <strong className="font-display mt-4 block text-xl">Publicar agora</strong>
              <span className="text-muted mt-1 block text-sm">Assistente guiado já existente.</span>
            </Link>
          )}
          {canPublishPalavra && (
            <Link
              href="/palavra-do-veneravel/publicar"
              className={`${panel} hover:border-accent block p-5`}
            >
              <span className={iconBadge}>
                <NotebookText size={24} />
              </span>
              <strong className="font-display mt-4 block text-xl">Publicar a Palavra</strong>
              <span className="text-muted mt-1 block text-sm">
                Portal interno e site público, como hoje.
              </span>
            </Link>
          )}
          {allowed.has('/admin/publicacoes') && (
            <Link href="/admin/publicacoes" className={`${panel} hover:border-accent block p-5`}>
              <span className={iconBadge}>
                <Newspaper size={24} />
              </span>
              <strong className="font-display mt-4 block text-xl">Ver publicações</strong>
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
            <span className={iconBadge}>
              <Landmark size={24} />
            </span>
            <strong className="font-display mt-4 block text-xl">Conferir o site público</strong>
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
                <span className={iconBadge}>
                  <History size={24} aria-hidden="true" />
                </span>
                <span className="text-muted mt-4 block text-xs font-medium uppercase tracking-wide">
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
            const ModuleIcon = moduleIcon(item.label);
            const content = (
              <>
                <span className={iconBadge}>
                  <ModuleIcon size={25} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span className="mt-4 flex items-start justify-between gap-3">
                  <strong className="font-display break-words text-xl leading-tight">
                    {item.label}
                  </strong>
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
              {(() => {
                const ToolIcon = toolIcon(tool);
                return (
                  <span className={iconBadge}>
                    <ToolIcon size={25} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                );
              })()}
              <span className="mt-4 flex items-start justify-between gap-3">
                <strong className="font-display break-words text-xl leading-tight">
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

      <section className={`${panel} p-5 sm:p-6`} aria-labelledby="conversao-telas">
        <p className="text-accent text-xs font-semibold uppercase tracking-widest">
          Conversão tela por tela
        </p>
        <h2 id="conversao-telas" className="font-display mt-1 text-xl font-semibold">
          Do Portal atual para a versão nova, sem perder nada
        </h2>
        <p className="text-muted mt-2 text-sm leading-relaxed">
          Ajuda curta: comece pela busca, registre o Evento como rascunho sem avisar ninguém,
          confira a prévia e só publique quando estiver certo. O banco atual continua o mesmo,
          só vinculando Irmão, Gestão, fotos, história e publicação.
        </p>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ['1 · Irmão', 'Início, perfil vivo, agenda, avisos importantes, Biblioteca, Conhecimento por grau e cartas.'],
            ['2 · Publicar', 'Evento único, notícia, fotos e WhatsApp dentro dele. Palavra no link próprio.'],
            ['3 · Cuidar e guardar', 'Irmãos, Gestões, honrarias, negócios, Memória, documentos e fotografias vinculados.'],
            ['4 · Site logado', 'Visitante vê o público. Irmão logado vê a camada fechada no mesmo visual do Site Novo.'],
          ].map(([titulo, texto]) => (
            <li key={titulo} className="border-border rounded-2xl border bg-[#f7f4ec] p-4">
              <strong className="font-display block text-lg">{titulo}</strong>
              <span className="text-muted mt-1 block text-sm leading-relaxed">{texto}</span>
            </li>
          ))}
        </ol>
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

import Link from 'next/link';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireAdminAreaPage } from '@/lib/auth/require-area-page';
import { canSeeGestao } from '@/lib/auth/is-admin-tier';
import { podePublicarPalavraDoVeneravel } from '@/modules/content/lib/palavra-do-veneravel-access';
import { ADMIN_AREAS, ADMIN_TOOLS } from '@/modules/admin/lib/admin-tool-directory';
import { buildGestaoAreas, canUseAdminTool } from '@/modules/admin/lib/admin-workspace';
import { loadDashboardOverview } from '@/modules/admin/lib/load-dashboard-overview';
import { gestaoUi as ui, normalizarBusca } from '@/modules/admin/components/gestao-ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Hoje · Gestão VL6' };

const SITE_URL = 'https://www.vl6.com.br/';

const dataHora = (iso: string) =>
  new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));

function primeiroNome(nome: string | null | undefined): string | null {
  const partes = nome?.trim().split(/\s+/) ?? [];
  return partes[0] ?? null;
}

/**
 * Página inicial da Gestão VL6 (tela Hoje): busca, o que precisa de
 * atenção, próximos acontecimentos, oito atalhos e as seis áreas. Tudo
 * filtrado pela permissão da sessão; nenhuma regra nova de acesso.
 */
export default async function GestaoHojePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [session, dados, params] = await Promise.all([
    requireAdminAreaPage('/admin/novo', canSeeGestao),
    loadDashboardOverview(),
    searchParams,
  ]);
  const container = createServerContainer();
  const [membro, podePalavra] = await Promise.all([
    container.repositories.member
      .findByUserId(session.authContext.tenantId, session.user.id)
      .catch(() => null),
    podePublicarPalavraDoVeneravel(session.authContext),
  ]);

  const ferramentas = ADMIN_TOOLS.filter((tool) =>
    canUseAdminTool(tool, session.authContext, session.role),
  );
  const liberadas = new Set(ferramentas.map((tool) => tool.href));
  const podeEvento =
    hasPermission(session.authContext, 'event:create') &&
    hasPermission(session.authContext, 'event:read');

  const termo = params.q?.trim() ?? '';
  const resultados = termo
    ? ferramentas.filter((tool) =>
        normalizarBusca(
          `${tool.label} ${tool.group} ${tool.description ?? ''} ${ADMIN_AREAS[tool.area].title}`,
        ).includes(normalizarBusca(termo)),
      )
    : [];

  type Atalho = { href: string; rotulo: string; principal?: boolean; externo?: boolean };
  const atalhos = (
    [
      podeEvento
        ? { href: '/admin/novo/evento', rotulo: 'Publicar Evento', principal: true }
        : null,
      podePalavra ? { href: '/palavra-do-veneravel/publicar', rotulo: 'Publicar a Palavra' } : null,
      liberadas.has('/admin/conteudo/avisos')
        ? { href: '/admin/conteudo/avisos', rotulo: 'Avisos' }
        : null,
      liberadas.has('/admin/conteudo/agenda')
        ? { href: '/admin/conteudo/agenda', rotulo: 'Agenda e presença' }
        : null,
      liberadas.has('/admin/pessoas/irmaos')
        ? { href: '/admin/pessoas/irmaos', rotulo: 'Irmãos' }
        : null,
      liberadas.has('/admin/acervo') ? { href: '/admin/acervo', rotulo: 'Acervo' } : null,
      liberadas.has('/admin/conteudo/aviso-topo')
        ? { href: '/admin/conteudo/aviso-topo', rotulo: 'Aviso do topo do Site' }
        : null,
      { href: SITE_URL, rotulo: 'Ver o Site', externo: true },
    ] as (Atalho | null)[]
  ).filter((item): item is Atalho => item !== null);

  const areas = buildGestaoAreas(session.authContext, session.role);
  const tarefas = dados.tasks.slice(0, 6);
  const agenda = dados.agenda.slice(0, 4);
  const nome = primeiroNome(membro?.nomeCompleto);

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
      <section className={ui.cartao}>
        <p className={ui.rotulo}>Gestão VL6 · Hoje</p>
        <h1 className={`${ui.titulo} mt-2`}>{nome ? `Ir∴ ${nome}` : 'Gestão VL6'}</h1>
        <form method="get" role="search" className="mt-4 flex min-w-0 flex-wrap gap-2">
          <label htmlFor="busca-gestao" className="sr-only">
            Buscar na Gestão
          </label>
          <input
            id="busca-gestao"
            type="search"
            name="q"
            defaultValue={termo}
            placeholder="Buscar tela: Irmãos, livro, aviso, Cripta…"
            className={`${ui.campo} flex-1 basis-60`}
          />
          <button type="submit" className={ui.primario}>
            Buscar
          </button>
        </form>
      </section>

      {termo ? (
        <section className={ui.cartao} aria-labelledby="resultados">
          <h2 id="resultados" className={ui.subtitulo}>
            {resultados.length ? `Telas para “${termo}”` : `Nenhuma tela para “${termo}”`}
          </h2>
          {resultados.length ? (
            <ul className="m-0 mt-4 grid list-none grid-cols-[minmax(0,1fr)] gap-3 p-0 sm:grid-cols-2">
              {resultados.map((tool) => (
                <li key={tool.href} className="min-w-0">
                  <Link href={tool.href} className={`${ui.link} block h-full`}>
                    <span className={ui.rotulo}>{ADMIN_AREAS[tool.area].title}</span>
                    <span className={`${ui.linkTitulo} mt-1`}>{tool.label}</span>
                    {tool.description ? (
                      <span className={ui.linkTexto}>{tool.description}</span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className={`${ui.texto} mt-2`}>Tente outra palavra ou abra uma das áreas abaixo.</p>
          )}
          <Link href="/admin/novo" className={`${ui.secundario} mt-4`}>
            Limpar busca
          </Link>
        </section>
      ) : null}

      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
        <section className={ui.cartao} aria-labelledby="atencao">
          <h2 id="atencao" className={ui.subtitulo}>
            Precisa de atenção
          </h2>
          {tarefas.length ? (
            <ul className="m-0 mt-4 grid list-none grid-cols-[minmax(0,1fr)] gap-3 p-0">
              {tarefas.map((tarefa) => (
                <li key={`${tarefa.href}-${tarefa.label}`} className="min-w-0">
                  <Link href={tarefa.href} className={`${ui.link} flex items-start gap-3`}>
                    {tarefa.count !== null ? (
                      <span className="font-display min-w-12 text-center text-3xl font-bold leading-none text-[#0b1f3a] [font-variant-numeric:lining-nums]">
                        {tarefa.count}
                      </span>
                    ) : null}
                    <span className="min-w-0">
                      <span className={ui.linkTitulo}>{tarefa.label}</span>
                      <span className={ui.linkTexto}>{tarefa.detail}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className={`${ui.texto} mt-3`}>Nada pendente agora.</p>
          )}
          {dados.failures.length ? (
            <p className={`${ui.texto} mt-3`}>
              Algumas consultas não responderam: {dados.failures.join(', ')}.
            </p>
          ) : null}
        </section>

        <section className={ui.cartao} aria-labelledby="proximos">
          <h2 id="proximos" className={ui.subtitulo}>
            Próximos
          </h2>
          {agenda.length ? (
            <ul className="m-0 mt-4 grid list-none grid-cols-[minmax(0,1fr)] gap-3 p-0">
              {agenda.map((evento) => (
                <li key={evento.id} className="min-w-0">
                  <Link href={evento.href} className={`${ui.link} block`}>
                    <time
                      dateTime={evento.at}
                      className="text-sm font-extrabold text-[#8a6d12] [font-variant-numeric:lining-nums]"
                    >
                      {dataHora(evento.at)}
                    </time>
                    <span className={`${ui.linkTitulo} mt-1`}>{evento.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className={`${ui.texto} mt-3`}>Nenhum acontecimento marcado.</p>
          )}
        </section>
      </div>

      <section className={ui.cartao} aria-labelledby="atalhos">
        <h2 id="atalhos" className={ui.subtitulo}>
          Atalhos
        </h2>
        <ul className="m-0 mt-4 grid list-none grid-cols-2 gap-3 p-0 sm:grid-cols-4">
          {atalhos.map((atalho) => (
            <li key={atalho.href} className="min-w-0">
              <Link
                href={atalho.href}
                {...(atalho.externo ? { target: '_blank', rel: 'noreferrer' } : {})}
                className={`${atalho.principal ? ui.primario : ui.secundario} h-full w-full px-3 text-center`}
              >
                {atalho.rotulo}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="areas">
        <h2 id="areas" className={`${ui.subtitulo} mb-3`}>
          Áreas
        </h2>
        <ul className="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {areas.map((area) => (
            <li key={area.key} className="min-w-0">
              <Link href={area.href} className={`${ui.link} block h-full`}>
                <span className="font-display block text-[22px] font-bold leading-tight text-[#0b1f3a]">
                  {area.title}
                </span>
                <span className={ui.linkTexto}>{area.description}</span>
                <span className="mt-2 block text-sm font-extrabold text-[#8a6d12] [font-variant-numeric:lining-nums]">
                  {area.total} {area.total === 1 ? 'tela' : 'telas'} ›
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

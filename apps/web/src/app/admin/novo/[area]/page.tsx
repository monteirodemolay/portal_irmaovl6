import Link from '@/components/link';
import { notFound, redirect } from 'next/navigation';
import { hasPermission } from '@vl6/domain';
import { requireAdminAreaPage } from '@/lib/auth/require-area-page';
import { canSeeAdministracao, canSeeGestao } from '@/lib/auth/is-admin-tier';
import {
  ADMIN_AREA_ORDER,
  ADMIN_AREAS,
  AREA_ANTIGA,
  type AdminWorkspaceArea,
} from '@/modules/admin/lib/admin-tool-directory';
import { buildGestaoArea, type AdminLink } from '@/modules/admin/lib/admin-workspace';
import { loadDashboardOverview } from '@/modules/admin/lib/load-dashboard-overview';
import { MODULOS_GESTAO } from '@/modules/admin/lib/modulos-gestao';
import { numerosDoModulo, pendenciasDoModulo } from '@/modules/admin/lib/painel-numeros';
import {
  carregarAgenda,
  roteiroEmprestimo,
  roteiroNovoIrmao,
  type Roteiro,
} from '@/modules/membership/lib/acompanhamentos';
import { AjudaBotao } from '@/modules/admin/components/ajuda-botao';
import { PortaPublicar } from '@/modules/publicacao/components/porta-publicar';
import { TabelaAgenda } from '@/modules/admin/components/tabela-agenda';
import { gestaoUi as ui } from '@/components/gestao-ui';
import { carregarAvisosDeSeguranca, LIMITE_FALHAS_LOGIN_DIA } from '@/modules/metricas/lib/avisos';

export const dynamic = 'force-dynamic';

function isArea(value: string): value is AdminWorkspaceArea {
  return (ADMIN_AREA_ORDER as string[]).includes(value);
}

export async function generateMetadata({ params }: { params: Promise<{ area: string }> }) {
  const { area } = await params;
  return {
    title: isArea(area) ? `${ADMIN_AREAS[area].title} · Gestão VL6` : 'Gestão VL6',
  };
}

function ListaDeTelas({ itens }: { itens: AdminLink[] }) {
  return (
    <ul className="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-3 p-0 sm:grid-cols-2">
      {itens.map((item) => (
        <li key={item.href} className="min-w-0">
          <Link href={item.href} className={`${ui.link} block h-full`}>
            <span className={ui.linkTitulo}>{item.label}</span>
            {item.description ? <span className={ui.linkTexto}>{item.description}</span> : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function BlocoRoteiro({ roteiro }: { roteiro: Roteiro }) {
  return (
    <section className={ui.cartao} aria-labelledby={`roteiro-${roteiro.titulo}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className={ui.rotulo}>Acompanhamento · cuida: {roteiro.responsavel}</p>
          <h2 id={`roteiro-${roteiro.titulo}`} className={`${ui.subtitulo} mt-1`}>
            {roteiro.titulo}: {roteiro.total} {roteiro.total === 1 ? 'pendente' : 'pendentes'}
          </h2>
        </div>
        <AjudaBotao titulo={roteiro.titulo}>{roteiro.explicacao}</AjudaBotao>
      </div>
      {roteiro.itens.length === 0 ? (
        <p className={`${ui.texto} mt-3`}>Nada pendente.</p>
      ) : (
        <ul className="m-0 mt-4 grid list-none gap-3 p-0">
          {roteiro.itens.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e7ddc4] bg-white px-4 py-3"
            >
              <div className="min-w-0">
                <p className="m-0 font-semibold text-[#0b1f3a]">
                  {item.titulo}
                  {item.atrasado ? (
                    <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-900">
                      Atrasado
                    </span>
                  ) : null}
                </p>
                <p className="m-0 text-sm text-[#5b687d]">{item.detalhe}</p>
                <ol className="m-0 mt-2 flex list-none flex-wrap gap-2 p-0 text-xs font-semibold">
                  {item.passos.map((passo) => (
                    <li
                      key={passo.nome}
                      className={
                        passo.feito
                          ? 'rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-900'
                          : 'rounded-full border border-[#e2d5b5] px-2 py-0.5 text-[#5b687d]'
                      }
                    >
                      {passo.feito ? '✓ ' : ''}
                      {passo.nome}
                    </li>
                  ))}
                </ol>
              </div>
              <Link href={item.href} className={ui.secundario}>
                {item.acao}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/**
 * Painel de um módulo da Gestão VL6 (19/12/2026, segunda versão): números,
 * o que pede atenção, acompanhamento, o que fazer e as demais telas, tudo
 * filtrado pelos perfis da sessão. Cada tela mantém a própria verificação
 * de permissão no servidor.
 */
export default async function GestaoModuloPage({ params }: { params: Promise<{ area: string }> }) {
  const { area } = await params;
  if (AREA_ANTIGA[area]) redirect(`/admin/novo/${AREA_ANTIGA[area]}`);
  if (!isArea(area)) notFound();
  const session = await requireAdminAreaPage(`/admin/novo/${area}`, canSeeGestao);
  const pagina = buildGestaoArea(area, session.authContext, session.role);
  const pode = (p: Parameters<typeof hasPermission>[1]) => hasPermission(session.authContext, p);

  const extrasSistema =
    area === 'sistema' &&
    canSeeAdministracao(session.role) &&
    pode('user:manage') &&
    pode('member:manage')
      ? [
          {
            href: '/admin/novo/administracao/usuario-teste',
            label: 'Conta teste do Irmão comum',
            description: 'Ver o Portal como um Irmão comum, sem aparecer nas listas.',
          },
        ]
      : [];
  const mais = [...pagina.mais, ...extrasSistema];
  if (
    area !== 'publicar' &&
    pagina.principais.length + mais.length + pagina.eventual.length === 0
  ) {
    notFound();
  }

  const [dados, roteiro, agenda, avisos] = await Promise.all([
    loadDashboardOverview(),
    area === 'irmaos' && pode('member:read')
      ? roteiroNovoIrmao(session.authContext.tenantId)
      : area === 'biblioteca' && pode('libraryItem:manage')
        ? roteiroEmprestimo(session.authContext.tenantId)
        : Promise.resolve(null),
    area === 'agenda' && pode('event:read')
      ? carregarAgenda(session.authContext.tenantId)
      : Promise.resolve(null),
    area === 'auditoria' && pode('tenant:manage')
      ? carregarAvisosDeSeguranca(session.authContext.tenantId).catch(() => null)
      : Promise.resolve(null),
  ]);
  const numeros = numerosDoModulo(dados, area);
  const pendencias = pendenciasDoModulo(dados, area);
  const modulo = MODULOS_GESTAO[area];

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
      {area === 'publicar' ? (
        <PortaPublicar session={session} />
      ) : (
        <section className="rounded-3xl p-6 text-white" style={{ backgroundColor: modulo.cor }}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="m-0 text-xs font-semibold uppercase tracking-[0.18em] text-white/70">
                Gestão VL6
              </p>
              <h1 className="vl6-titulo-tela mt-1">{pagina.title}</h1>
              <p className="mt-2 max-w-2xl text-sm text-white/85">{pagina.description}</p>
            </div>
            <AjudaBotao titulo={`Como usar: ${pagina.title}`}>{modulo.ajuda}</AjudaBotao>
          </div>
          {numeros.length > 0 ? (
            <dl className="m-0 mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {numeros.map((n) => (
                <Link
                  key={n.key}
                  href={n.href}
                  className="rounded-2xl bg-white/10 px-4 py-3 hover:bg-white/15"
                  title={n.detail}
                >
                  <dt className="text-xs font-semibold text-white/75">{n.label}</dt>
                  <dd className="font-display m-0 text-3xl font-semibold">{n.value}</dd>
                </Link>
              ))}
            </dl>
          ) : null}
        </section>
      )}

      {pendencias.length > 0 ? (
        <section className={ui.cartao} aria-labelledby="atencao">
          <h2 id="atencao" className={ui.subtitulo}>
            Pede atenção
          </h2>
          <ul className="m-0 mt-4 grid list-none gap-3 p-0">
            {pendencias.map((t) => (
              <li key={t.href}>
                <Link href={t.href} className={`${ui.link} flex items-start gap-4`}>
                  <span className="font-display min-w-10 text-3xl font-semibold text-[#0b1f3a]">
                    {t.count}
                  </span>
                  <span>
                    <span className={ui.linkTitulo}>{t.label}</span>
                    <span className={ui.linkTexto}>{t.detail}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {avisos && (avisos.exclusoes24h > 0 || avisos.falhasLogin24h >= LIMITE_FALHAS_LOGIN_DIA) ? (
        <section className={ui.cartao} aria-labelledby="avisos-seguranca">
          <h2 id="avisos-seguranca" className={ui.subtitulo}>
            Pede atenção
          </h2>
          <ul className="m-0 mt-4 grid list-none gap-3 p-0">
            {avisos.exclusoes24h > 0 ? (
              <li>
                <Link
                  href="/admin/configuracoes/auditoria?acao=delete"
                  className={`${ui.link} block`}
                >
                  <span className={ui.linkTitulo}>
                    {avisos.exclusoes24h} exclusão(ões) nas últimas 24 horas
                  </span>
                  <span className={ui.linkTexto}>Veja quem excluiu e o que saiu.</span>
                </Link>
              </li>
            ) : null}
            {avisos.falhasLogin24h >= LIMITE_FALHAS_LOGIN_DIA ? (
              <li>
                <Link href="/admin/metricas/falhas" className={`${ui.link} block`}>
                  <span className={ui.linkTitulo}>
                    {avisos.falhasLogin24h} logins que falharam nas últimas 24 horas
                  </span>
                  <span className={ui.linkTexto}>
                    Pode ser senha esquecida ou tentativa de invasão.
                  </span>
                </Link>
              </li>
            ) : null}
          </ul>
        </section>
      ) : null}

      {roteiro ? <BlocoRoteiro roteiro={roteiro} /> : null}
      {agenda ? <TabelaAgenda {...agenda} /> : null}

      {area !== 'publicar' && pagina.principais.length > 0 && (
        <section className={ui.cartao} aria-labelledby="fazer">
          <h2 id="fazer" className={ui.subtitulo}>
            O que fazer
          </h2>
          <div className="mt-4">
            <ListaDeTelas itens={pagina.principais} />
          </div>
        </section>
      )}

      {mais.length > 0 && (
        <section className={ui.cartao} aria-labelledby="mais">
          <h2 id="mais" className={ui.subtitulo}>
            Outras telas
          </h2>
          <div className="mt-4">
            <ListaDeTelas itens={mais} />
          </div>
        </section>
      )}

      {pagina.eventual.length > 0 && (
        <details className={ui.cartao}>
          <summary className="font-display flex min-h-11 cursor-pointer items-center text-2xl font-bold text-[#0b1f3a]">
            Uso eventual
          </summary>
          <p className={`${ui.texto} mt-2`}>
            Conferências, lixeiras, migrações e diagnóstico. Cada tela pede confirmação antes de
            executar.
          </p>
          <div className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
            {pagina.eventual.map((grupo) => (
              <div key={grupo.section} className="min-w-0">
                <h3 className={ui.rotulo}>{grupo.section}</h3>
                <div className="mt-3">
                  <ListaDeTelas itens={grupo.items} />
                </div>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

import Link from 'next/link';
import { requirePagePermission } from '@/lib/auth/require-permission';
import { gestaoUi as ui } from '@/modules/admin/components/gestao-ui';
import { AjudaBotao } from '@/modules/admin/components/ajuda-botao';
import { carregarDias, somarBlocos } from '@/modules/metricas/lib/leitura';
import { carregarAvisosDeSeguranca, LIMITE_FALHAS_LOGIN_DIA } from '@/modules/metricas/lib/avisos';
import { carregarErrosDoSentry } from '@/modules/metricas/lib/sentry';
import { AbasMetricas, ColunasPorDia, Numero } from '@/modules/metricas/components/pecas';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Métricas e Auditoria · Gestão VL6' };

/** Visão geral do módulo Métricas e Auditoria (só Administração). */
export default async function MetricasVisaoGeralPage() {
  const session = await requirePagePermission('tenant:manage');
  const tenantId = session.authContext.tenantId;
  const [dias, avisos, sentry] = await Promise.all([
    carregarDias(tenantId, 30),
    carregarAvisosDeSeguranca(tenantId),
    carregarErrosDoSentry(),
  ]);
  const hoje = dias.at(-1);
  const ultimos7 = dias.slice(-7);
  const portal30 = somarBlocos(dias.map((d) => d.portal));
  const portal7 = somarBlocos(ultimos7.map((d) => d.portal));
  const site30 = somarBlocos(dias.map((d) => d.site));
  const site7 = somarBlocos(ultimos7.map((d) => d.site));

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className={ui.rotulo}>Gestão VL6</p>
          <h1 className={ui.titulo}>Métricas e Auditoria</h1>
          <p className={`${ui.texto} mt-1`}>
            Como o Portal e o Site estão sendo usados, e o que pede cuidado.
          </p>
        </div>
        <AjudaBotao titulo="Como ler esta tela">
          Os números vêm das páginas abertas no Portal e no Site. Visitante do Site não é
          identificado; Irmão logado aparece pelo nome em Acessos do Portal. A Auditoria mostra quem
          mudou o quê. Falhas reúne os erros do sistema e os logins que não deram certo.
        </AjudaBotao>
      </header>

      <AbasMetricas atual="/admin/metricas" />

      {avisos.exclusoes24h > 0 || avisos.falhasLogin24h >= LIMITE_FALHAS_LOGIN_DIA ? (
        <section
          className="rounded-3xl border border-amber-300 bg-amber-50 p-5"
          aria-labelledby="avisos"
        >
          <h2 id="avisos" className={ui.subtitulo}>
            Pede atenção
          </h2>
          <ul className="m-0 mt-3 grid list-none gap-2 p-0 text-[15px] text-[#43536b]">
            {avisos.exclusoes24h > 0 ? (
              <li>
                <Link
                  href="/admin/configuracoes/auditoria?acao=delete"
                  className="font-bold underline"
                >
                  {avisos.exclusoes24h} exclusão(ões) nas últimas 24 horas
                </Link>
              </li>
            ) : null}
            {avisos.falhasLogin24h >= LIMITE_FALHAS_LOGIN_DIA ? (
              <li>
                <Link href="/admin/metricas/falhas" className="font-bold underline">
                  {avisos.falhasLogin24h} tentativas de login que falharam nas últimas 24 horas
                </Link>
              </li>
            ) : null}
          </ul>
        </section>
      ) : null}

      <section className={ui.cartao} aria-labelledby="portal">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="portal" className={ui.subtitulo}>
            Portal do Irmão
          </h2>
          <Link href="/admin/metricas/acessos" className="text-sm font-bold underline">
            Ver acessos
          </Link>
        </div>
        <dl className="m-0 mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Numero rotulo="Páginas hoje" valor={hoje?.portal.total ?? 0} />
          <Numero rotulo="Irmãos hoje" valor={Object.keys(hoje?.portal.irmaos ?? {}).length} />
          <Numero rotulo="Irmãos em 7 dias" valor={Object.keys(portal7.irmaos).length} />
          <Numero rotulo="Irmãos em 30 dias" valor={Object.keys(portal30.irmaos).length} />
        </dl>
        <div className="mt-5">
          <p className={ui.rotulo}>Páginas abertas por dia, últimos 30 dias</p>
          <div className="mt-2">
            <ColunasPorDia dias={dias.map((d) => ({ dia: d.dia, valor: d.portal.total }))} />
          </div>
        </div>
      </section>

      <section className={ui.cartao} aria-labelledby="site">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="site" className={ui.subtitulo}>
            Site vl6.com.br
          </h2>
          <Link href="/admin/metricas/site" className="text-sm font-bold underline">
            Ver o Site
          </Link>
        </div>
        <dl className="m-0 mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Numero rotulo="Visitas hoje" valor={hoje?.site.visitas ?? 0} />
          <Numero rotulo="Visitas em 7 dias" valor={site7.visitas} />
          <Numero rotulo="Visitas em 30 dias" valor={site30.visitas} />
          <Numero rotulo="Páginas em 30 dias" valor={site30.total} />
        </dl>
        <div className="mt-5">
          <p className={ui.rotulo}>Visitas por dia, últimos 30 dias</p>
          <div className="mt-2">
            <ColunasPorDia dias={dias.map((d) => ({ dia: d.dia, valor: d.site.visitas }))} />
          </div>
        </div>
      </section>

      <section className={ui.cartao} aria-labelledby="cuidado">
        <h2 id="cuidado" className={ui.subtitulo}>
          Segurança e falhas
        </h2>
        <dl className="m-0 mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Numero rotulo="Exclusões em 24 horas" valor={avisos.exclusoes24h} />
          <Numero rotulo="Logins que falharam em 24 horas" valor={avisos.falhasLogin24h} />
          <Numero
            rotulo="Erros do sistema em 7 dias"
            valor={sentry.ok ? sentry.totalSemana : '—'}
            detalhe={sentry.ok ? undefined : 'Sentry sem leitura'}
          />
        </dl>
        <p className="m-0 mt-4 flex flex-wrap gap-3">
          <Link href="/admin/configuracoes/auditoria" className={ui.secundario}>
            Abrir a Auditoria
          </Link>
          <Link href="/admin/metricas/falhas" className={ui.secundario}>
            Ver falhas
          </Link>
          <Link href="/admin/acervo/metricas" className={ui.secundario}>
            Métricas do Acervo
          </Link>
        </p>
      </section>
    </div>
  );
}

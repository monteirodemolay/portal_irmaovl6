import { requirePagePermission } from '@/lib/auth/require-permission';
import { gestaoUi as ui } from '@/modules/admin/components/gestao-ui';
import { AjudaBotao } from '@/modules/admin/components/ajuda-botao';
import { carregarDias, maiores, somarBlocos } from '@/modules/metricas/lib/leitura';
import { DIAS_DA_SEMANA, rotuloDoCaminho } from '@/modules/metricas/lib/rotulos';
import {
  AbasMetricas,
  Barras,
  ColunasPorDia,
  Numero,
  Periodo,
  lerDias,
} from '@/modules/metricas/components/pecas';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Site vl6.com.br · Gestão VL6' };

export default async function MetricasDoSitePage({
  searchParams,
}: {
  searchParams: Promise<{ dias?: string }>;
}) {
  const session = await requirePagePermission('tenant:manage');
  const dias = lerDias((await searchParams).dias);
  const lista = await carregarDias(session.authContext.tenantId, dias);
  const total = somarBlocos(lista.map((d) => d.site));
  const porHora = Array.from({ length: 24 }, (_, h) => ({
    rotulo: `${String(h).padStart(2, '0')}h`,
    valor: total.horas[String(h)] ?? 0,
  })).filter((h) => h.valor > 0);
  const porSemana = DIAS_DA_SEMANA.map((rotulo, i) => ({
    rotulo,
    valor: lista.filter((d) => d.semana === i).reduce((s, d) => s + d.site.visitas, 0),
  }));
  const paginasPorVisita = total.visitas ? (total.total / total.visitas).toFixed(1) : '0';

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className={ui.rotulo}>Métricas e Auditoria</p>
          <h1 className={ui.titulo}>Site vl6.com.br</h1>
        </div>
        <AjudaBotao titulo="O que aparece aqui">
          Visitas ao site público da Loja. Ninguém é identificado: visita é cada vez que alguém abre
          o site; visitante é cada aparelho diferente no dia. A origem diz de onde a pessoa chegou
          (Google, Instagram, WhatsApp ou digitando o endereço).
        </AjudaBotao>
      </header>
      <AbasMetricas atual="/admin/metricas/site" />
      <Periodo atual={dias} base="/admin/metricas/site" />

      <section className={ui.cartao} aria-labelledby="resumo">
        <h2 id="resumo" className="sr-only">
          Resumo
        </h2>
        <dl className="m-0 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Numero rotulo="Visitas" valor={total.visitas} />
          <Numero rotulo="Visitantes por dia (soma)" valor={total.visitantes} />
          <Numero rotulo="Páginas vistas" valor={total.total} />
          <Numero rotulo="Páginas por visita" valor={paginasPorVisita} />
        </dl>
        <div className="mt-5">
          <ColunasPorDia dias={lista.map((d) => ({ dia: d.dia, valor: d.site.visitas }))} />
        </div>
      </section>

      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
        <section className={ui.cartao} aria-labelledby="paginas">
          <h2 id="paginas" className={ui.subtitulo}>
            Páginas mais vistas
          </h2>
          <div className="mt-4">
            <Barras
              itens={maiores(total.paginas, 12).map((p) => ({
                rotulo: rotuloDoCaminho(p.chave),
                valor: p.valor,
              }))}
            />
          </div>
        </section>
        <section className={ui.cartao} aria-labelledby="origem">
          <h2 id="origem" className={ui.subtitulo}>
            De onde chegaram
          </h2>
          <div className="mt-4">
            <Barras
              itens={maiores(total.origens).map((p) => ({ rotulo: p.chave, valor: p.valor }))}
            />
          </div>
        </section>
        <section className={ui.cartao} aria-labelledby="horas">
          <h2 id="horas" className={ui.subtitulo}>
            Horários de mais visita
          </h2>
          <div className="mt-4">
            <Barras itens={porHora} />
          </div>
        </section>
        <section className={ui.cartao} aria-labelledby="semana">
          <h2 id="semana" className={ui.subtitulo}>
            Dias da semana
          </h2>
          <div className="mt-4">
            <Barras itens={porSemana} />
          </div>
        </section>
        <section className={`${ui.cartao} lg:col-span-2`} aria-labelledby="aparelhos">
          <h2 id="aparelhos" className={ui.subtitulo}>
            Aparelhos
          </h2>
          <div className="mt-4 grid gap-5 sm:grid-cols-3">
            <Barras
              itens={maiores(total.tipos).map((p) => ({ rotulo: p.chave, valor: p.valor }))}
            />
            <Barras
              itens={maiores(total.sistemas).map((p) => ({ rotulo: p.chave, valor: p.valor }))}
            />
            <Barras
              itens={maiores(total.navegadores).map((p) => ({ rotulo: p.chave, valor: p.valor }))}
            />
          </div>
        </section>
      </div>
    </div>
  );
}

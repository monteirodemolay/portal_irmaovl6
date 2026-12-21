import Link from '@/components/link';
import { requirePagePermission } from '@/lib/auth/require-permission';
import { gestaoUi as ui } from '@/modules/admin/components/gestao-ui';
import { AjudaBotao } from '@/modules/admin/components/ajuda-botao';
import {
  carregarAcessosDe,
  carregarAcessosDosIrmaos,
  carregarDias,
  irmaosDosDias,
  maiores,
  somarBlocos,
} from '@/modules/metricas/lib/leitura';
import { DIAS_DA_SEMANA, rotuloDoCaminho } from '@/modules/metricas/lib/rotulos';
import {
  AbasMetricas,
  Barras,
  ColunasPorDia,
  FORMATO_DATA_HORA,
  Numero,
  Periodo,
  lerDias,
} from '@/modules/metricas/components/pecas';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Acessos do Portal · Gestão VL6' };

function haQuanto(data: Date | null): string {
  if (!data) return 'Nunca entrou';
  const dias = Math.floor((Date.now() - data.getTime()) / 86_400_000);
  if (dias === 0) return 'Hoje';
  if (dias === 1) return 'Ontem';
  return `Há ${dias} dias`;
}

export default async function AcessosDoPortalPage({
  searchParams,
}: {
  searchParams: Promise<{ dias?: string; irmao?: string }>;
}) {
  const session = await requirePagePermission('tenant:manage');
  const tenantId = session.authContext.tenantId;
  const params = await searchParams;
  const dias = lerDias(params.dias);
  const irmaoId = typeof params.irmao === 'string' ? params.irmao : null;

  const [listaDias, irmaos, detalhe] = await Promise.all([
    carregarDias(tenantId, dias),
    carregarAcessosDosIrmaos(tenantId),
    irmaoId ? carregarAcessosDe(tenantId, irmaoId) : Promise.resolve(null),
  ]);
  const total = somarBlocos(listaDias.map((d) => d.portal));
  const porSemana = DIAS_DA_SEMANA.map((rotulo, i) => ({
    rotulo,
    valor: listaDias.filter((d) => d.semana === i).reduce((s, d) => s + d.portal.total, 0),
  }));
  const porHora = Array.from({ length: 24 }, (_, h) => ({
    rotulo: `${String(h).padStart(2, '0')}h`,
    valor: total.horas[String(h)] ?? 0,
  })).filter((h) => h.valor > 0);
  const entraram = irmaos.filter((i) => i.ultimoAcesso);
  const nunca = irmaos.filter((i) => !i.ultimoAcesso);
  const irmaoAberto = irmaoId ? irmaos.find((i) => i.userId === irmaoId) : null;

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className={ui.rotulo}>Métricas e Auditoria</p>
          <h1 className={ui.titulo}>Acessos do Portal</h1>
        </div>
        <AjudaBotao titulo="O que aparece aqui">
          Cada página aberta por um Irmão logado no Portal conta aqui. Toque no nome de um Irmão
          para ver as últimas páginas que ele abriu, com data, hora e aparelho. O detalhe fica
          guardado por 3 meses; depois fica só o resumo de cada mês, na Visão geral.
        </AjudaBotao>
      </header>
      <AbasMetricas atual="/admin/metricas/acessos" />
      <Periodo atual={dias} base="/admin/metricas/acessos" />

      <section className={ui.cartao} aria-labelledby="resumo">
        <h2 id="resumo" className="sr-only">
          Resumo
        </h2>
        <dl className="m-0 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Numero rotulo="Páginas abertas" valor={total.total} />
          <Numero rotulo="Irmãos que entraram" valor={irmaosDosDias(listaDias).length} />
          <Numero rotulo="Contas de Irmãos" valor={irmaos.length} />
          <Numero
            rotulo="Nunca entraram"
            valor={nunca.length}
            detalhe="desde o início dos registros"
          />
        </dl>
        <div className="mt-5">
          <ColunasPorDia dias={listaDias.map((d) => ({ dia: d.dia, valor: d.portal.total }))} />
        </div>
      </section>

      {irmaoAberto && detalhe ? (
        <section className={ui.cartao} aria-labelledby="detalhe">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="detalhe" className={ui.subtitulo}>
              {irmaoAberto.nome}
            </h2>
            <Link
              href={`/admin/metricas/acessos?dias=${dias}`}
              className="text-sm font-bold underline"
            >
              Fechar
            </Link>
          </div>
          {detalhe.length === 0 ? (
            <p className={`${ui.texto} mt-3`}>Nenhuma página registrada para este Irmão ainda.</p>
          ) : (
            <ul className="m-0 mt-4 grid list-none gap-2 p-0">
              {detalhe.map((a, i) => (
                <li key={i} className="rounded-2xl border border-[#e7dfca] bg-white px-4 py-3">
                  <p className="m-0 font-semibold text-[#0b1f3a]">{rotuloDoCaminho(a.caminho)}</p>
                  <p className="m-0 text-sm text-[#5b687d]">
                    {FORMATO_DATA_HORA.format(a.quando)} · {a.aparelho}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
        <section className={ui.cartao} aria-labelledby="paginas">
          <h2 id="paginas" className={ui.subtitulo}>
            Telas mais abertas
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
        <section className={ui.cartao} aria-labelledby="horas">
          <h2 id="horas" className={ui.subtitulo}>
            Horários de mais uso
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
        <section className={ui.cartao} aria-labelledby="aparelhos">
          <h2 id="aparelhos" className={ui.subtitulo}>
            Aparelhos
          </h2>
          <div className="mt-4 grid gap-5">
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

      <section className={ui.cartao} aria-labelledby="irmaos">
        <h2 id="irmaos" className={ui.subtitulo}>
          Último acesso de cada Irmão
        </h2>
        <ul className="m-0 mt-4 grid list-none gap-2 p-0">
          {entraram.map((i) => (
            <li key={i.userId}>
              <Link
                href={`/admin/metricas/acessos?dias=${dias}&irmao=${i.userId}#detalhe`}
                className={`${ui.link} grid gap-1 sm:grid-cols-[minmax(0,1fr)_auto]`}
              >
                <span className={ui.linkTitulo}>{i.nome}</span>
                <span className="text-sm font-bold text-[#0b1f3a]">{haQuanto(i.ultimoAcesso)}</span>
                <span className="text-sm text-[#5b687d] sm:col-span-2">
                  {i.ultimoAcesso ? FORMATO_DATA_HORA.format(i.ultimoAcesso) : ''}
                  {i.ultimoAparelho ? ` · ${i.ultimoAparelho}` : ''}
                  {i.total ? ` · ${i.total} páginas` : ''}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {nunca.length > 0 ? (
          <details className="mt-5">
            <summary className="min-h-11 cursor-pointer font-bold text-[#0b1f3a]">
              Nunca entraram ({nunca.length})
            </summary>
            <ul className="m-0 mt-3 grid list-none gap-1 p-0 text-[15px] text-[#43536b] sm:grid-cols-2">
              {nunca.map((i) => (
                <li key={i.userId}>{i.nome}</li>
              ))}
            </ul>
          </details>
        ) : null}
      </section>
    </div>
  );
}

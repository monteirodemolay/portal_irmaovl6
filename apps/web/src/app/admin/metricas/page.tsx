import Link from '@/components/link';
import { requirePagePermission } from '@/lib/auth/require-permission';
import { gestaoUi as ui } from '@/components/gestao-ui';
import { AjudaBotao } from '@/modules/admin/components/ajuda-botao';
import { diaEHora } from '@/modules/metricas/lib/colecoes';
import { carregarPainel } from '@/modules/metricas/lib/carregar-painel';
import { LIMITE_FALHAS_LOGIN_DIA } from '@/modules/metricas/lib/avisos';
import {
  DIAS_AFASTADO,
  dataCurta,
  lerPeriodo,
  nomeDoMes,
  ordenar,
  paginasComNome,
  telasDosIrmaos,
  type DiaDoPainel,
} from '@/modules/metricas/lib/painel';
import {
  AbasMetricas,
  Barras,
  FORMATO_DATA_HORA,
  Numero,
} from '@/modules/metricas/components/pecas';
import {
  CardIndicador,
  Legenda,
  SeletorDePeriodo,
  enderecoDoRelatorio,
} from '@/modules/metricas/components/painel-pecas';
import {
  COR_PORTAL,
  COR_SITE,
  LinhaComparada,
  MapaDeCalor,
} from '@/modules/metricas/components/graficos';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Painel de Métricas · Gestão VL6' };

function pct(parte: number, total: number): string {
  return total ? `${Math.round((parte / total) * 100)}%` : '—';
}

function irmaosNoDia(x: DiaDoPainel): number {
  return new Set(
    [x.portal, x.siteIrmaos, x.gestao].flatMap((b) =>
      Object.entries(b.irmaos)
        .filter(([, n]) => n > 0)
        .map(([id]) => id),
    ),
  ).size;
}

const tituloDoBloco = 'm-0 mb-3 text-sm font-extrabold text-[#0b1f3a]';
const nota = 'm-0 mt-3 text-[13px] text-[#5b687d]';

/**
 * Painel de Métricas (fase 2, aprovado por Luís em 20/12/2026): responde se
 * os Irmãos usam o Portal, se o Site traz gente nova, se a comunicação
 * chega e se o sistema está saudável. Só Administração.
 * Especificação: docs/architecture/31-painel-de-metricas.md.
 */
export default async function PainelDeMetricasPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requirePagePermission('tenant:manage');
  const tenantId = session.authContext.tenantId;
  const periodo = lerPeriodo(await searchParams);
  const hoje = diaEHora(new Date()).dia;
  const d = await carregarPainel(tenantId, periodo);
  const ind = d.indicadores;
  const comDetalhe = !d.resumoDoMes;
  const pontos = (lista: DiaDoPainel[], f: (x: DiaDoPainel) => number) =>
    lista.map((x) => ({ dia: x.dia, valor: f(x) }));
  const nunca = d.afastados.filter((a) => a.diasSemEntrar === null).length;
  const semDetalhe = <p className={ui.texto}>O detalhe por dia deste mês já não está guardado.</p>;

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className={ui.rotulo}>Gestão VL6</p>
          <h1 className={ui.titulo}>Painel de Métricas</h1>
          <p className={`${ui.texto} mt-1`}>
            Como os Irmãos usam o Portal, quem o Site traz, se a comunicação chega e se o sistema
            está saudável.
          </p>
        </div>
        <AjudaBotao titulo="Como ler este Painel">
          Escolha o período no alto. Cada card compara com o período anterior do mesmo tamanho; a
          porcentagem só aparece quando o período anterior tem 20 ou mais, senão aparece o número. O
          uso do Portal não conta as telas da Gestão, e o Irmão logado no Site não entra na conta do
          público. O relatório em PDF traz só números; o Excel traz também os nomes.
        </AjudaBotao>
      </header>

      <AbasMetricas atual="/admin/metricas" />

      <div className="flex flex-wrap items-start justify-between gap-3">
        <SeletorDePeriodo periodo={periodo} meses={d.mesesFechados} hoje={hoje} />
        <div className="flex flex-wrap gap-2">
          <a href={enderecoDoRelatorio(periodo, 'xlsx')} className={ui.secundario}>
            Baixar Excel
          </a>
          <a href={enderecoDoRelatorio(periodo, 'pdf')} className={ui.primario}>
            Baixar relatório em PDF
          </a>
        </div>
      </div>
      <p className="m-0 text-sm text-[#5b687d]">
        Mostrando {periodo.rotulo}, comparado com {periodo.rotuloAnterior}.
        {d.resumoDoMes
          ? ' Este mês já não tem o detalhe por dia; os números vêm do resumo guardado.'
          : ''}
      </p>

      {d.seguranca.exclusoes24h > 0 || d.seguranca.falhasLogin24h >= LIMITE_FALHAS_LOGIN_DIA ? (
        <section
          className="rounded-3xl border border-amber-300 bg-amber-50 p-5"
          aria-labelledby="atencao"
        >
          <h2 id="atencao" className={ui.subtitulo}>
            Pede atenção
          </h2>
          <ul className="m-0 mt-3 grid list-none gap-2 p-0 text-[15px] text-[#43536b]">
            {d.seguranca.exclusoes24h > 0 ? (
              <li>
                <Link
                  href="/admin/configuracoes/auditoria?acao=delete"
                  className="font-bold underline"
                >
                  {d.seguranca.exclusoes24h} exclusão(ões) nas últimas 24 horas
                </Link>
              </li>
            ) : null}
            {d.seguranca.falhasLogin24h >= LIMITE_FALHAS_LOGIN_DIA ? (
              <li>
                <Link href="/admin/metricas/falhas" className="font-bold underline">
                  {d.seguranca.falhasLogin24h} tentativas de login que falharam nas últimas 24 horas
                </Link>
              </li>
            ) : null}
          </ul>
        </section>
      ) : null}

      {d.leituras.length > 0 ? (
        <section
          className="rounded-3xl border border-[#e7dfca] bg-[#fbf7ec] p-5 sm:p-6"
          aria-labelledby="leituras"
        >
          <h2 id="leituras" className={ui.subtitulo}>
            O que os números dizem
          </h2>
          <ul className="m-0 mt-3 grid gap-1.5 pl-5 text-[15px] leading-relaxed text-[#43536b]">
            {d.leituras.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <section
        className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr))]"
        aria-label="Indicadores principais"
      >
        <CardIndicador
          pergunta="Os Irmãos estão usando o Portal?"
          valor={`${ind.adesao}%`}
          descricao={`${ind.irmaosQueEntraram} de ${ind.contas} Irmãos com conta entraram`}
          atual={ind.adesao}
          anterior={ind.adesaoAnterior}
          unidade=" pontos"
          meta={ind.adesao}
        />
        <CardIndicador
          pergunta="O Site traz gente nova?"
          valor={ind.visitas.toLocaleString('pt-BR')}
          descricao={`visitas do público · ${ind.paginasPorVisita.toLocaleString('pt-BR')} páginas por visita`}
          atual={ind.visitas}
          anterior={ind.visitasAnterior}
        />
        <CardIndicador
          pergunta="Quantos buscaram contato?"
          valor={String(ind.contatos)}
          descricao={
            ordenar(d.total.site.contatos, 4)
              .map((c) => `${c.rotulo} ${c.valor}`)
              .join(' · ') || 'cliques no WhatsApp, e-mail, telefone e formulário'
          }
          atual={ind.contatos}
          anterior={ind.contatosAnterior}
        />
        <CardIndicador
          pergunta="A comunicação chega?"
          valor={ind.leitura === null ? '—' : `${ind.leitura}%`}
          descricao={
            ind.leitura === null
              ? 'nenhum Aviso publicado no período'
              : 'dos destinatários leram os Avisos do período'
          }
          atual={ind.leitura ?? undefined}
          anterior={ind.leituraAnterior}
          unidade=" pontos"
        />
      </section>

      <section className="grid min-w-0 gap-4" aria-labelledby="portal">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="portal" className={ui.subtitulo}>
            Portal do Irmão
          </h2>
          <Link href="/admin/metricas/acessos" className="text-sm font-bold underline">
            Ver acessos de cada Irmão
          </Link>
        </div>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
          <div className={ui.cartao}>
            <p className={tituloDoBloco}>Irmãos que entraram, por dia</p>
            {comDetalhe ? (
              <>
                <Legenda
                  itens={[
                    { cor: COR_PORTAL, rotulo: 'Período atual' },
                    { cor: '#a9b1bf', rotulo: 'Período anterior', tracejado: true },
                  ]}
                />
                <LinhaComparada
                  atual={pontos(d.dias, irmaosNoDia)}
                  anterior={pontos(d.anterior, irmaosNoDia)}
                  cor={COR_PORTAL}
                  rotulo="Irmãos que entraram por dia"
                  unidade="Irmãos"
                />
              </>
            ) : (
              semDetalhe
            )}
          </div>
          <div className={ui.cartao}>
            <p className={tituloDoBloco}>Frequência no período</p>
            <Barras
              cor={COR_PORTAL}
              itens={[
                { rotulo: '4 dias ou mais', valor: ind.frequentes },
                { rotulo: '1 a 3 dias', valor: ind.poucosDias },
                { rotulo: 'Não entraram', valor: Math.max(0, ind.contas - ind.irmaosQueEntraram) },
              ]}
            />
            <p className={nota}>
              Conta os dias diferentes em que cada Irmão entrou, para um Irmão muito ativo não
              distorcer a média.
            </p>
          </div>
        </div>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
          <div className={ui.cartao}>
            <p className={tituloDoBloco}>Telas mais usadas pelos Irmãos</p>
            <Barras cor={COR_PORTAL} itens={telasDosIrmaos(d.total)} />
          </div>
          <div className={ui.cartao}>
            <p className={tituloDoBloco}>
              Irmãos afastados ({DIAS_AFASTADO} dias ou mais sem entrar)
            </p>
            {d.afastados.length === 0 ? (
              <p className={ui.texto}>Nenhum Irmão afastado.</p>
            ) : (
              <>
                <ul className="m-0 grid max-h-80 list-none gap-2 overflow-y-auto p-0">
                  {d.afastados.map((a) => (
                    <li
                      key={a.userId}
                      className="flex flex-wrap items-baseline justify-between gap-2 rounded-2xl border border-[#e7dfca] bg-white px-4 py-2.5"
                    >
                      <span className="font-semibold text-[#0b1f3a]">{a.nome}</span>
                      <span className="text-sm text-[#5b687d]">
                        {a.ultimoAcesso
                          ? `há ${a.diasSemEntrar} dias · ${FORMATO_DATA_HORA.format(a.ultimoAcesso)}`
                          : 'nunca entrou'}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className={nota}>
                  {d.afastados.length - nunca} sem entrar há {DIAS_AFASTADO} dias ou mais e {nunca}{' '}
                  que nunca entraram. Os nomes aparecem só aqui e no Excel.
                </p>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="grid min-w-0 gap-4" aria-labelledby="site">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="site" className={ui.subtitulo}>
            Site vl6.com.br
          </h2>
          <Link href="/admin/metricas/site" className="text-sm font-bold underline">
            Ver o Site em detalhe
          </Link>
        </div>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
          <div className={ui.cartao}>
            <p className={tituloDoBloco}>Visitas do público, por dia</p>
            {comDetalhe ? (
              <>
                <Legenda
                  itens={[
                    { cor: COR_SITE, rotulo: 'Período atual' },
                    { cor: '#a9b1bf', rotulo: 'Período anterior', tracejado: true },
                  ]}
                />
                <LinhaComparada
                  atual={pontos(d.dias, (x) => x.site.visitas)}
                  anterior={pontos(d.anterior, (x) => x.site.visitas)}
                  cor={COR_SITE}
                  rotulo="Visitas do público por dia"
                  unidade="visitas"
                />
              </>
            ) : (
              semDetalhe
            )}
          </div>
          <div className={ui.cartao}>
            <p className={tituloDoBloco}>De onde vêm as visitas</p>
            <Barras cor={COR_SITE} itens={ordenar(d.total.site.origens)} />
            <p className={nota}>
              Links divulgados pela Loja com a marca de origem, como
              https://www.vl6.com.br/?origem=instagram, aparecem com o nome certo.
            </p>
          </div>
        </div>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
          <div className={ui.cartao}>
            <p className={tituloDoBloco}>Contatos pelo Site</p>
            <dl className="m-0 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {['WhatsApp', 'E-mail', 'Telefone', 'Formulário'].map((c) => (
                <Numero key={c} rotulo={c} valor={d.total.site.contatos[c] ?? 0} />
              ))}
            </dl>
            <p className={nota}>
              Conta só o clique ou o envio, desde 21/12/2026. Ninguém é identificado.
            </p>
          </div>
          <div className={ui.cartao}>
            <p className={tituloDoBloco}>Páginas por onde o público entra</p>
            <Barras
              cor={COR_SITE}
              itens={paginasComNome(d.total.site.entradas)}
              vazio="A página de entrada é contada desde 21/12/2026."
            />
          </div>
        </div>
      </section>

      <section className={ui.cartao} aria-labelledby="calor">
        <h2 id="calor" className={ui.subtitulo}>
          Horários de pico
        </h2>
        <p className={`${ui.texto} mb-4 mt-1`}>
          Portal e Site juntos. Quanto mais escuro, mais páginas abertas.
        </p>
        {comDetalhe ? <MapaDeCalor matriz={d.calor} /> : semDetalhe}
      </section>

      <section className="grid min-w-0 gap-4" aria-labelledby="comunicacao">
        <h2 id="comunicacao" className={ui.subtitulo}>
          Comunicação
        </h2>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
          <div className={ui.cartao}>
            <p className={tituloDoBloco}>Avisos publicados no período</p>
            {!d.comunicacao ? (
              <p className={ui.texto}>Não foi possível ler os Avisos agora.</p>
            ) : d.comunicacao.avisos.length === 0 ? (
              <p className={ui.texto}>Nenhum Aviso publicado no período.</p>
            ) : (
              <table className="vl6-tabela w-full border-collapse text-left text-[15px] text-[#43536b]">
                <thead>
                  <tr className="border-b border-[#e7dfca] text-xs font-bold text-[#5b687d]">
                    <th className="py-2 pr-3">Aviso</th>
                    <th className="py-2 pr-3">Leram</th>
                    <th className="py-2">Ciência</th>
                  </tr>
                </thead>
                <tbody>
                  {d.comunicacao.avisos.map((a) => (
                    <tr key={a.id} className="border-b border-[#f1ebdc]">
                      <td data-rotulo="Aviso" className="py-2 pr-3 font-semibold text-[#0b1f3a]">
                        {a.titulo}
                      </td>
                      <td data-rotulo="Leram" className="py-2 pr-3 tabular-nums">
                        {pct(a.lidas, a.total)}
                      </td>
                      <td data-rotulo="Ciência" className="py-2 tabular-nums">
                        {a.pedeCiencia ? pct(a.ciente, a.total) : 'não pede'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <div className={ui.cartao}>
            <p className={tituloDoBloco}>Confirmações de presença</p>
            {!d.comunicacao ? (
              <p className={ui.texto}>Não foi possível ler a Agenda agora.</p>
            ) : d.comunicacao.eventos.length === 0 ? (
              <p className={ui.texto}>Nenhum evento com confirmação de presença no período.</p>
            ) : (
              <table className="vl6-tabela w-full border-collapse text-left text-[15px] text-[#43536b]">
                <thead>
                  <tr className="border-b border-[#e7dfca] text-xs font-bold text-[#5b687d]">
                    <th className="py-2 pr-3">Evento</th>
                    <th className="py-2 pr-3">Confirmaram</th>
                    <th className="py-2">Não vão</th>
                  </tr>
                </thead>
                <tbody>
                  {d.comunicacao.eventos.map((e) => (
                    <tr key={e.id} className="border-b border-[#f1ebdc]">
                      <td data-rotulo="Evento" className="py-2 pr-3 font-semibold text-[#0b1f3a]">
                        {e.titulo}
                        <span className="block text-xs font-normal text-[#5b687d]">
                          {dataCurta(e.data.slice(0, 10))}
                        </span>
                      </td>
                      <td data-rotulo="Confirmaram" className="py-2 pr-3 tabular-nums">
                        {e.confirmados}
                      </td>
                      <td data-rotulo="Não vão" className="py-2 tabular-nums">
                        {e.recusados}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </section>

      <section className={ui.cartao} aria-labelledby="sistema">
        <h2 id="sistema" className={ui.subtitulo}>
          Sistema e segurança
        </h2>
        <dl className="m-0 mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Numero
            rotulo="Erros do sistema em 7 dias"
            valor={d.sentry.ok ? d.sentry.totalSemana : '—'}
            detalhe={d.sentry.ok ? undefined : 'Sentry sem chave de leitura'}
          />
          <Numero rotulo="Logins que falharam em 24 horas" valor={d.seguranca.falhasLogin24h} />
          <Numero rotulo="Exclusões em 24 horas" valor={d.seguranca.exclusoes24h} />
          <Numero
            rotulo="Espaço no CMS do Wix"
            valor={d.uso ? d.uso.total : '—'}
            detalhe={d.uso ? `de 1.500 itens (${pct(d.uso.total, 1500)})` : undefined}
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
        <p className={`${nota} mt-4`}>
          No período, a Administração abriu {d.total.gestao.total} telas da Gestão e os Irmãos
          logados abriram {d.total.siteIrmaos.total} páginas do Site. Nenhuma das duas entra no uso
          do Portal nem na conta do público.
        </p>
      </section>

      <section className={ui.cartao} aria-labelledby="historico">
        <h2 id="historico" className={ui.subtitulo}>
          Histórico mês a mês
        </h2>
        <p className={`${ui.texto} mt-1`}>
          O resumo de cada mês fica guardado para sempre. O detalhe de cada dia fica 3 meses.
        </p>
        {d.historico && d.historico.length > 0 ? (
          <div className="mt-4 overflow-x-auto">
            <table className="vl6-tabela w-full min-w-[480px] border-collapse text-left text-[15px] text-[#43536b]">
              <thead>
                <tr className="border-b border-[#e7dfca] text-xs font-bold text-[#5b687d]">
                  <th className="py-2 pr-3">Mês</th>
                  <th className="py-2 pr-3">Irmãos que entraram</th>
                  <th className="py-2 pr-3">Páginas do Portal</th>
                  <th className="py-2 pr-3">Visitas ao Site</th>
                  <th className="py-2">Contatos</th>
                </tr>
              </thead>
              <tbody>
                {d.historico.map((m) => (
                  <tr key={m.mes} className="border-b border-[#f1ebdc]">
                    <td data-rotulo="Mês" className="py-2 pr-3 font-bold text-[#0b1f3a]">
                      <Link href={`/admin/metricas?mes=${m.mes}`} className="underline">
                        {nomeDoMes(m.mes)}
                      </Link>
                    </td>
                    <td data-rotulo="Irmãos que entraram" className="py-2 pr-3">
                      {Object.keys(m.irmaos).length}
                    </td>
                    <td data-rotulo="Páginas do Portal" className="py-2 pr-3">
                      {m.portal.total}
                    </td>
                    <td data-rotulo="Visitas ao Site" className="py-2 pr-3">
                      {m.site.visitas}
                    </td>
                    <td data-rotulo="Contatos" className="py-2">
                      {Object.values(m.site.contatos).reduce((s, n) => s + n, 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={`${ui.texto} mt-3`}>
            {d.historico
              ? 'O primeiro resumo aparece aqui quando o mês atual fechar.'
              : 'O histórico aparece quando o banco das Métricas no Wix estiver ligado.'}
          </p>
        )}
      </section>
    </div>
  );
}

import { Document, Image, Page, Polyline, StyleSheet, Svg, Text, View } from '@react-pdf/renderer';
import type { DadosDoPainel } from '../lib/carregar-painel';
import {
  DIAS_AFASTADO,
  META_ADESAO,
  ordenar,
  paginasComNome,
  telasDosIrmaos,
  textoDaVariacao,
  variacao,
} from '../lib/painel';
import { DIAS_DA_SEMANA } from '../lib/rotulos';

/**
 * Relatório de Métricas em PDF (fase 2, aprovado por Luís em 20/12/2026).
 * Só números: pode ser mostrado em sessão sem expor nenhum Irmão.
 */

const AZUL = '#0b1f3a';
const PORTAL = '#2d5aa8';
const SITE = '#b8872a';
const CINZA = '#5b687d';
const LINHA = '#e7dfca';

const s = StyleSheet.create({
  page: {
    padding: 36,
    paddingBottom: 48,
    fontSize: 9.5,
    fontFamily: 'Helvetica',
    color: '#43536b',
  },
  capa: { alignItems: 'center', marginBottom: 14 },
  brasao: { width: 54, height: 54, marginBottom: 6 },
  loja: { fontSize: 8, color: CINZA, letterSpacing: 1, textTransform: 'uppercase' },
  titulo: { fontSize: 19, fontFamily: 'Times-Bold', color: AZUL, marginTop: 4 },
  sub: { fontSize: 9, color: CINZA, marginTop: 2 },
  secao: { fontSize: 13, fontFamily: 'Times-Bold', color: AZUL, marginTop: 14, marginBottom: 6 },
  leitura: { marginBottom: 2 },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  card: { width: '48.5%', border: `0.8pt solid ${LINHA}`, borderRadius: 6, padding: 8 },
  pergunta: { fontSize: 8, color: '#8a6d12', fontFamily: 'Helvetica-Bold' },
  valor: { fontSize: 22, fontFamily: 'Times-Bold', color: AZUL, marginTop: 2 },
  descricao: { fontSize: 8.5, marginTop: 1 },
  variacao: { fontSize: 8, fontFamily: 'Helvetica-Bold', marginTop: 3, color: CINZA },
  duas: { flexDirection: 'row', gap: 12 },
  coluna: { flex: 1 },
  rotulo: { fontSize: 9, fontFamily: 'Helvetica-Bold', color: AZUL, marginBottom: 4 },
  barraLinha: { flexDirection: 'row', alignItems: 'center', marginBottom: 3 },
  barraNome: { width: '42%', fontSize: 8.5 },
  barraTrilho: { width: '44%', height: 6, backgroundColor: '#f1ead6', borderRadius: 3 },
  barraNumero: {
    width: '14%',
    textAlign: 'right',
    fontSize: 8.5,
    fontFamily: 'Helvetica-Bold',
    color: AZUL,
  },
  tabelaCab: {
    flexDirection: 'row',
    borderBottom: `0.8pt solid ${AZUL}`,
    paddingBottom: 3,
    marginBottom: 2,
  },
  tabelaLinha: { flexDirection: 'row', borderBottom: `0.5pt solid ${LINHA}`, paddingVertical: 3 },
  nota: { fontSize: 7.5, color: CINZA, marginTop: 4 },
  rodape: {
    position: 'absolute',
    bottom: 22,
    left: 36,
    right: 36,
    fontSize: 7,
    color: '#999999',
    textAlign: 'center',
  },
});

function Barras({ itens, cor }: { itens: { rotulo: string; valor: number }[]; cor: string }) {
  if (itens.length === 0) return <Text style={s.nota}>Sem dados neste período.</Text>;
  const max = Math.max(1, ...itens.map((i) => i.valor));
  return (
    <View>
      {itens.map((i) => (
        <View key={i.rotulo} style={s.barraLinha} wrap={false}>
          <Text style={s.barraNome}>{i.rotulo}</Text>
          <View style={s.barraTrilho}>
            <View
              style={{
                width: i.valor > 0 ? `${Math.max(2, Math.round((i.valor / max) * 100))}%` : 0,
                height: 6,
                backgroundColor: cor,
                borderRadius: 3,
              }}
            />
          </View>
          <Text style={s.barraNumero}>{i.valor}</Text>
        </View>
      ))}
    </View>
  );
}

function Linha({ atual, anterior, cor }: { atual: number[]; anterior: number[]; cor: string }) {
  const L = 250;
  const A = 70;
  const max = Math.max(1, ...atual, ...anterior);
  const pts = (v: number[]) =>
    v
      .map(
        (n, i) =>
          `${(L * (v.length === 1 ? 0.5 : i / (v.length - 1))).toFixed(1)},${(A - (A - 4) * (n / max)).toFixed(1)}`,
      )
      .join(' ');
  return (
    <View>
      <Svg width={L} height={A}>
        {anterior.length > 1 ? (
          <Polyline
            points={pts(anterior)}
            stroke="#a9b1bf"
            strokeWidth={1.2}
            strokeDasharray="3 3"
            fill="none"
          />
        ) : null}
        {atual.length > 1 ? (
          <Polyline points={pts(atual)} stroke={cor} strokeWidth={1.6} fill="none" />
        ) : null}
      </Svg>
      <Text style={s.nota}>
        Linha cheia: período atual. Tracejada: período anterior. Máximo: {max}.
      </Text>
    </View>
  );
}

function Tabela({
  cabecalho,
  linhas,
  larguras,
}: {
  cabecalho: string[];
  linhas: string[][];
  larguras: string[];
}) {
  return (
    <View>
      <View style={s.tabelaCab} fixed>
        {cabecalho.map((c, i) => (
          <Text
            key={c}
            style={{ width: larguras[i], fontFamily: 'Helvetica-Bold', fontSize: 8.5, color: AZUL }}
          >
            {c}
          </Text>
        ))}
      </View>
      {linhas.map((l, j) => (
        <View key={j} style={s.tabelaLinha} wrap={false}>
          {l.map((c, i) => (
            <Text key={i} style={{ width: larguras[i], fontSize: 8.5 }}>
              {c}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}

function Card({
  pergunta,
  valor,
  descricao,
  atual,
  anterior,
  unidade,
}: {
  pergunta: string;
  valor: string;
  descricao: string;
  atual?: number;
  anterior?: number | null;
  unidade?: string;
}) {
  return (
    <View style={s.card} wrap={false}>
      <Text style={s.pergunta}>{pergunta}</Text>
      <Text style={s.valor}>{valor}</Text>
      <Text style={s.descricao}>{descricao}</Text>
      {atual !== undefined ? (
        <Text style={s.variacao}>
          {textoDaVariacao(variacao(atual, anterior ?? null), unidade)}
        </Text>
      ) : null}
    </View>
  );
}

export function RelatorioMetricasPdf({
  dados,
  brasao,
  nomeDaLoja,
}: {
  dados: DadosDoPainel;
  brasao: string | null;
  nomeDaLoja: string;
}) {
  const ind = dados.indicadores;
  const geradoEm = new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  }).format(new Date(dados.geradoEm));
  const irmaosNoDia = (x: DadosDoPainel['dias'][number]) =>
    new Set(
      [x.portal, x.siteIrmaos, x.gestao].flatMap((b) =>
        Object.entries(b.irmaos)
          .filter(([, n]) => n > 0)
          .map(([id]) => id),
      ),
    ).size;
  const nunca = dados.afastados.filter((a) => a.diasSemEntrar === null).length;
  const picos = dados.calor
    .flatMap((linha, sem) =>
      linha.map((v, h) => ({ rotulo: `${DIAS_DA_SEMANA[sem]}, ${h}h`, valor: v })),
    )
    .filter((p) => p.valor > 0)
    .sort((a, b) => b.valor - a.valor)
    .slice(0, 5);
  const titulo = `Relatório de Métricas · ${dados.periodo.rotulo}`;

  return (
    <Document title={titulo} author={nomeDaLoja}>
      <Page size="A4" style={s.page} wrap>
        <View style={s.capa}>
          {brasao ? <Image src={brasao} style={s.brasao} /> : null}
          <Text style={s.loja}>{nomeDaLoja}</Text>
          <Text style={s.titulo}>Relatório de Métricas</Text>
          <Text style={s.sub}>
            {dados.periodo.rotulo.charAt(0).toUpperCase() + dados.periodo.rotulo.slice(1)},
            comparado com {dados.periodo.rotuloAnterior} · emitido em {geradoEm}
          </Text>
        </View>

        <Text style={s.secao}>O que os números dizem</Text>
        {dados.leituras.length === 0 ? (
          <Text style={s.nota}>Ainda sem dados suficientes neste período.</Text>
        ) : (
          dados.leituras.map((l) => (
            <Text key={l} style={s.leitura}>
              • {l}
            </Text>
          ))
        )}

        <Text style={s.secao}>Indicadores</Text>
        <View style={s.cards}>
          <Card
            pergunta="Os Irmãos estão usando o Portal?"
            valor={`${ind.adesao}%`}
            descricao={`${ind.irmaosQueEntraram} de ${ind.contas} Irmãos com conta entraram · meta ${META_ADESAO}%`}
            atual={ind.adesao}
            anterior={ind.adesaoAnterior}
            unidade=" pontos"
          />
          <Card
            pergunta="O Site traz gente nova?"
            valor={ind.visitas.toLocaleString('pt-BR')}
            descricao={`visitas do público · ${ind.paginasPorVisita.toLocaleString('pt-BR')} páginas por visita`}
            atual={ind.visitas}
            anterior={ind.visitasAnterior}
          />
          <Card
            pergunta="Quantos buscaram contato?"
            valor={String(ind.contatos)}
            descricao={
              ordenar(dados.total.site.contatos, 4)
                .map((c) => `${c.rotulo} ${c.valor}`)
                .join(' · ') || 'cliques no WhatsApp, e-mail, telefone e formulário'
            }
            atual={ind.contatos}
            anterior={ind.contatosAnterior}
          />
          <Card
            pergunta="A comunicação chega?"
            valor={ind.leitura === null ? '—' : `${ind.leitura}%`}
            descricao={
              ind.leitura === null
                ? 'nenhum Aviso publicado no período'
                : 'dos destinatários leram os Avisos'
            }
            atual={ind.leitura ?? undefined}
            anterior={ind.leituraAnterior}
            unidade=" pontos"
          />
        </View>

        <Text style={s.secao}>Portal do Irmão</Text>
        <View style={s.duas}>
          <View style={s.coluna}>
            <Text style={s.rotulo}>Irmãos que entraram, por dia</Text>
            {dados.resumoDoMes ? (
              <Text style={s.nota}>Detalhe por dia não guardado para este mês.</Text>
            ) : (
              <Linha
                atual={dados.dias.map(irmaosNoDia)}
                anterior={dados.anterior.map(irmaosNoDia)}
                cor={PORTAL}
              />
            )}
          </View>
          <View style={s.coluna}>
            <Text style={s.rotulo}>Frequência no período</Text>
            <Barras
              cor={PORTAL}
              itens={[
                { rotulo: '4 dias ou mais', valor: ind.frequentes },
                { rotulo: '1 a 3 dias', valor: ind.poucosDias },
                { rotulo: 'Não entraram', valor: Math.max(0, ind.contas - ind.irmaosQueEntraram) },
              ]}
            />
            <Text style={s.nota}>
              Afastados: {dados.afastados.length - nunca} há {DIAS_AFASTADO} dias ou mais sem entrar
              e {nunca} que nunca entraram.
            </Text>
          </View>
        </View>
        <View style={{ marginTop: 8 }} wrap={false}>
          <Text style={s.rotulo}>Telas mais usadas pelos Irmãos</Text>
          <Barras cor={PORTAL} itens={telasDosIrmaos(dados.total, 6)} />
        </View>

        <Text style={s.secao} break>
          Site vl6.com.br
        </Text>
        <View style={s.duas}>
          <View style={s.coluna}>
            <Text style={s.rotulo}>Visitas do público, por dia</Text>
            {dados.resumoDoMes ? (
              <Text style={s.nota}>Detalhe por dia não guardado para este mês.</Text>
            ) : (
              <Linha
                atual={dados.dias.map((x) => x.site.visitas)}
                anterior={dados.anterior.map((x) => x.site.visitas)}
                cor={SITE}
              />
            )}
          </View>
          <View style={s.coluna}>
            <Text style={s.rotulo}>De onde vêm as visitas</Text>
            <Barras cor={SITE} itens={ordenar(dados.total.site.origens, 6)} />
          </View>
        </View>
        <View style={[s.duas, { marginTop: 8 }]}>
          <View style={s.coluna}>
            <Text style={s.rotulo}>Contatos pelo Site</Text>
            <Barras
              cor={SITE}
              itens={['WhatsApp', 'E-mail', 'Telefone', 'Formulário'].map((c) => ({
                rotulo: c,
                valor: dados.total.site.contatos[c] ?? 0,
              }))}
            />
          </View>
          <View style={s.coluna}>
            <Text style={s.rotulo}>Páginas por onde o público entra</Text>
            <Barras cor={SITE} itens={paginasComNome(dados.total.site.entradas, 6)} />
          </View>
        </View>

        <Text style={s.secao}>Horários de pico</Text>
        <Barras cor={PORTAL} itens={picos} />

        <Text style={s.secao}>Comunicação</Text>
        {dados.comunicacao && dados.comunicacao.avisos.length > 0 ? (
          <Tabela
            cabecalho={['Aviso', 'Destinatários', 'Leram', 'Ciência']}
            larguras={['55%', '15%', '15%', '15%']}
            linhas={dados.comunicacao.avisos.map((a) => [
              a.titulo,
              String(a.total),
              a.total ? `${Math.round((a.lidas / a.total) * 100)}%` : '—',
              a.pedeCiencia && a.total ? `${Math.round((a.ciente / a.total) * 100)}%` : 'não pede',
            ])}
          />
        ) : (
          <Text style={s.nota}>Nenhum Aviso publicado no período.</Text>
        )}
        <View style={{ marginTop: 8 }}>
          {dados.comunicacao && dados.comunicacao.eventos.length > 0 ? (
            <Tabela
              cabecalho={['Evento', 'Data', 'Confirmaram', 'Não vão']}
              larguras={['52%', '18%', '15%', '15%']}
              linhas={dados.comunicacao.eventos.map((e) => [
                e.titulo,
                new Intl.DateTimeFormat('pt-BR', {
                  dateStyle: 'short',
                  timeZone: 'America/Sao_Paulo',
                }).format(new Date(e.data)),
                String(e.confirmados),
                String(e.recusados),
              ])}
            />
          ) : (
            <Text style={s.nota}>Nenhum evento com confirmação de presença no período.</Text>
          )}
        </View>

        <Text style={s.secao}>Sistema e segurança</Text>
        <Tabela
          cabecalho={['Indicador', 'Valor']}
          larguras={['70%', '30%']}
          linhas={[
            [
              'Erros do sistema nos últimos 7 dias',
              dados.sentry.ok ? String(dados.sentry.totalSemana) : 'sem leitura',
            ],
            ['Logins que falharam nas últimas 24 horas', String(dados.seguranca.falhasLogin24h)],
            ['Exclusões nas últimas 24 horas', String(dados.seguranca.exclusoes24h)],
            ['Telas da Gestão abertas no período', String(dados.total.gestao.total)],
            [
              'Itens das Métricas no CMS do Wix',
              dados.uso ? `${dados.uso.total} de 1.500` : 'sem leitura',
            ],
          ]}
        />
        <Text style={s.nota}>
          Este relatório traz só números e não identifica nenhum Irmão nem visitante. O uso do
          Portal não conta as telas da Gestão, e o Irmão logado no Site não entra na conta do
          público.
        </Text>

        <Text
          style={s.rodape}
          fixed
          render={({ pageNumber, totalPages }) =>
            `${titulo} · Página ${pageNumber} de ${totalPages}`
          }
        />
      </Page>
    </Document>
  );
}

import { acontecimentoPublicado } from '@vl6/domain';
import 'server-only';
import { createServerContainer } from '@vl6/infra';
import type { Dia } from './leitura';
import {
  carregarAcessosDosIrmaos,
  carregarMesesFechados,
  carregarUsoDoWix,
  type MesFechado,
  type UsoDoWix,
} from './leitura';
import { carregarDiasDaLista } from './leitura';
import { carregarAvisosDeSeguranca } from './avisos';
import { carregarErrosDoSentry, type ResultadoSentry } from './sentry';
import {
  afastados,
  calcularIndicadores,
  diasPorIrmao,
  escreverLeituras,
  horarioDePico,
  mapaDeCalor,
  somar,
  tinhaDados,
  type Afastado,
  type Comunicacao,
  type Indicadores,
  type Periodo,
} from './painel';
import type { Bloco } from './bloco';

const DEDUPE_AVISO = (id: string) => `announcement:${id}:user:`;

function noPeriodo(data: Date | null, dias: string[]): boolean {
  if (!data || dias.length === 0) return false;
  const dia = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(data);
  return dia >= dias[0]! && dia <= dias[dias.length - 1]!;
}

/**
 * Avisos publicados e eventos com confirmação de presença no período.
 * Lê o banco só quando alguém abre o Painel ou gera um relatório.
 */
export async function carregarComunicacao(
  tenantId: string,
  dias: string[],
): Promise<Comunicacao | null> {
  try {
    const container = createServerContainer();
    const primeiro = new Date(`${dias[0]}T00:00:00-03:00`);
    const ultimo = new Date(`${dias[dias.length - 1]}T23:59:59-03:00`);
    const [todos, eventosDoPeriodo] = await Promise.all([
      container.repositories.announcement.listAll(tenantId),
      container.repositories.event.listInRange(tenantId, primeiro, ultimo),
    ]);
    const eventos = eventosDoPeriodo.filter(acontecimentoPublicado);
    const doPeriodo = todos
      .filter((a) => a.publicado && noPeriodo(a.dataPublicacao, dias))
      .slice(0, 20);
    const avisos = await Promise.all(
      doPeriodo.map(async (a) => {
        const n = await container.repositories.notification.listByDedupeKeyPrefix(
          tenantId,
          DEDUPE_AVISO(a.id),
        );
        return {
          id: a.id,
          titulo: a.titulo,
          publicadoEm: a.dataPublicacao?.toISOString() ?? '',
          total: n.length,
          lidas: n.filter((x) => x.lida).length,
          pedeCiencia: a.requiresAcknowledgement,
          ciente: n.filter((x) => x.acknowledgedAt !== null).length,
        };
      }),
    );
    const comPresenca = eventos.filter((e) => e.exigeConfirmacaoPresenca).slice(0, 20);
    const presencas = await Promise.all(
      comPresenca.map(async (e) => {
        const lista = await container.repositories.eventAttendance.listByEvent(e.id);
        return {
          id: e.id,
          titulo: e.titulo,
          data: e.dataInicio.toISOString(),
          confirmados: lista.filter((x) => x.statusPresenca === 'confirmado').length,
          recusados: lista.filter((x) => x.statusPresenca === 'recusado').length,
        };
      }),
    );
    return {
      avisos: avisos.sort((a, b) => b.publicadoEm.localeCompare(a.publicadoEm)),
      eventos: presencas.sort((a, b) => b.data.localeCompare(a.data)),
    };
  } catch {
    return null;
  }
}

export interface IrmaoNoPainel {
  userId: string;
  nome: string;
  ultimoAcesso: string | null;
  diasNoPeriodo: number;
  paginasNoTotal: number;
}

/** Tudo o que o Painel, o PDF e o Excel mostram, já tratado. */
export interface DadosDoPainel {
  periodo: Periodo;
  geradoEm: string;
  dias: Dia[];
  anterior: Dia[];
  /** Mês já sem detalhe por dia: só o resumo guardado. */
  resumoDoMes: MesFechado | null;
  total: { site: Bloco; siteIrmaos: Bloco; portal: Bloco; gestao: Bloco };
  indicadores: Indicadores;
  leituras: string[];
  calor: number[][];
  irmaos: IrmaoNoPainel[];
  afastados: Afastado[];
  comunicacao: Comunicacao | null;
  seguranca: { exclusoes24h: number; falhasLogin24h: number };
  sentry: ResultadoSentry;
  uso: UsoDoWix | null;
  mesesFechados: string[];
  /** Resumos permanentes de cada mês, do mais novo ao mais antigo (null sem o Wix). */
  historico: MesFechado[] | null;
}

export async function carregarPainel(tenantId: string, periodo: Periodo): Promise<DadosDoPainel> {
  const [dias, anterior, irmaosBrutos, comunicacao, comunicacaoAnterior, seg, sentry, uso, meses] =
    await Promise.all([
      carregarDiasDaLista(tenantId, periodo.dias),
      carregarDiasDaLista(tenantId, periodo.anterior),
      carregarAcessosDosIrmaos(tenantId),
      carregarComunicacao(tenantId, periodo.dias),
      carregarComunicacao(tenantId, periodo.anterior),
      carregarAvisosDeSeguranca(tenantId),
      carregarErrosDoSentry(),
      carregarUsoDoWix(),
      carregarMesesFechados(tenantId),
    ]);

  // Mês antigo, já sem detalhe: usa o resumo permanente.
  let resumoDoMes: MesFechado | null = null;
  if (periodo.mes && !tinhaDados(dias)) {
    resumoDoMes = meses?.find((m) => m.mes === periodo.mes) ?? null;
  }

  const total = resumoDoMes
    ? {
        site: resumoDoMes.site,
        siteIrmaos: resumoDoMes.siteIrmaos,
        portal: resumoDoMes.portal,
        gestao: resumoDoMes.gestao,
      }
    : {
        site: somar(dias.map((d) => d.site)),
        siteIrmaos: somar(dias.map((d) => d.siteIrmaos)),
        portal: somar(dias.map((d) => d.portal)),
        gestao: somar(dias.map((d) => d.gestao)),
      };

  const contasAtivas = irmaosBrutos.map((i) => i.userId);
  const indicadores = calcularIndicadores({
    dias,
    anterior,
    contasAtivas,
    comunicacao,
    comunicacaoAnterior,
  });
  if (resumoDoMes) {
    const ids = Object.keys(resumoDoMes.irmaos).filter((id) => contasAtivas.includes(id));
    indicadores.irmaosQueEntraram = ids.length;
    indicadores.adesao = contasAtivas.length
      ? Math.round((ids.length / contasAtivas.length) * 100)
      : 0;
    indicadores.visitas = total.site.visitas;
    indicadores.contatos = Object.values(total.site.contatos).reduce((s, n) => s + n, 0);
  }

  const presentes = diasPorIrmao(dias);
  const calor = mapaDeCalor(dias);
  const lista = afastados(
    irmaosBrutos.map((i) => ({ userId: i.userId, nome: i.nome, ultimoAcesso: i.ultimoAcesso })),
  );
  const leituras = escreverLeituras({
    ind: indicadores,
    site: total.site,
    pico: horarioDePico(calor),
    afastados: lista.length,
    periodo,
  });

  return {
    periodo,
    geradoEm: new Date().toISOString(),
    dias,
    anterior,
    resumoDoMes,
    total,
    indicadores,
    leituras,
    calor,
    irmaos: irmaosBrutos.map((i) => ({
      userId: i.userId,
      nome: i.nome,
      ultimoAcesso: i.ultimoAcesso?.toISOString() ?? null,
      diasNoPeriodo: presentes.get(i.userId) ?? 0,
      paginasNoTotal: i.total,
    })),
    afastados: lista,
    comunicacao,
    seguranca: seg,
    sentry,
    uso,
    mesesFechados: (meses ?? []).map((m) => m.mes),
    historico: meses,
  };
}

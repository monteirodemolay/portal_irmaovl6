import type { Event } from '@vl6/domain';

/**
 * Agenda da Loja (desenho aprovado por Luís em 29/12/2026): uma linha por
 * compromisso, próximos e já realizados separados, datas no horário de
 * Brasília. Só entram sessões, reuniões e eventos. Data pessoal
 * (aniversário) nunca entra; compromisso particular fica em `/agenda`.
 */
export type GrupoAgenda = 'sessao' | 'reuniao' | 'evento';
export type RespostaPresenca = 'confirmado' | 'recusado' | 'pendente' | null;

export interface ItemAgenda {
  id: string;
  grupo: GrupoAgenda;
  /** Nome do tipo na linha: Sessão, Reunião, Palestra, Paramaçônica... */
  rotulo: string;
  titulo: string;
  /** Dia em Brasília, `AAAA-MM-DD`. */
  chave: string;
  dia: string;
  semana: string;
  mes: string;
  /** "20h", "19h30" ou `null` quando o evento não tem horário. */
  hora: string | null;
  /** "Segunda-feira, 11 de janeiro". */
  dataPorExtenso: string;
  local: string | null;
  descricao: string | null;
  realizado: boolean;
  pedePresenca: boolean;
  resposta: RespostaPresenca;
}

export interface AgendaMontada {
  proximos: ItemAgenda[];
  /** Mais recente primeiro. */
  realizados: ItemAgenda[];
  /** Recesso em andamento: vira uma faixa, não uma linha da lista. */
  recesso: { titulo: string; ate: string } | null;
}

const ROTULOS: Record<Event['tipo'], string> = {
  sessao: 'Sessão',
  reuniao: 'Reunião',
  evento: 'Evento',
  curso: 'Curso',
  palestra: 'Palestra',
  confraternizacao: 'Confraternização',
  recesso: 'Recesso',
  aniversario: 'Aniversário',
};

const FUSO = 'America/Sao_Paulo';

function formatar(data: Date, opcoes: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('pt-BR', { ...opcoes, timeZone: FUSO }).format(data);
}

export function chaveDoDia(data: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: FUSO,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(data);
}

function maiuscula(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function horaCurta(data: Date): string | null {
  const [hora = '00', minuto = '00'] = formatar(data, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).split(':');
  if (hora === '00' && minuto === '00') return null;
  return `${Number(hora)}h${minuto === '00' ? '' : minuto}`;
}

/** O compromisso segue em Próximos até terminar o dia (ou o último dia) dele. */
function jaPassou(evento: Event, hoje: string): boolean {
  const ultimoDia = evento.dataFim ? chaveDoDia(evento.dataFim) : chaveDoDia(evento.dataInicio);
  const primeiroDia = chaveDoDia(evento.dataInicio);
  // Sessão que termina depois da meia-noite não fica "próxima" no dia seguinte.
  const variosDias =
    evento.dataFim !== null &&
    evento.dataFim.getTime() - evento.dataInicio.getTime() > 24 * 60 * 60 * 1000;
  return (variosDias ? ultimoDia : primeiroDia) < hoje;
}

export function montarAgenda(
  eventos: Event[],
  agora: Date,
  respostas: ReadonlyMap<string, RespostaPresenca> = new Map(),
): AgendaMontada {
  const hoje = chaveDoDia(agora);
  const ordenados = eventos
    .filter((evento) => evento.tipo !== 'aniversario' && !evento.deletedAt)
    .sort((a, b) => a.dataInicio.getTime() - b.dataInicio.getTime());

  const recessoAtual = ordenados.find(
    (evento) =>
      evento.tipo === 'recesso' && chaveDoDia(evento.dataInicio) <= hoje && !jaPassou(evento, hoje),
  );

  const itens = ordenados
    .filter((evento) => evento !== recessoAtual)
    .map((evento): ItemAgenda => {
      const local = evento.local?.trim() ?? '';
      return {
        id: evento.id,
        grupo: evento.tipo === 'sessao' || evento.tipo === 'reuniao' ? evento.tipo : 'evento',
        rotulo: evento.agendaContext === 'paramaconica' ? 'Paramaçônica' : ROTULOS[evento.tipo],
        titulo: evento.titulo,
        chave: chaveDoDia(evento.dataInicio),
        dia: formatar(evento.dataInicio, { day: '2-digit' }),
        semana: formatar(evento.dataInicio, { weekday: 'short' }).replace('.', ''),
        mes: maiuscula(formatar(evento.dataInicio, { month: 'long', year: 'numeric' })),
        hora: evento.tipo === 'recesso' ? null : horaCurta(evento.dataInicio),
        dataPorExtenso: maiuscula(
          formatar(evento.dataInicio, { weekday: 'long', day: 'numeric', month: 'long' }),
        ),
        local: /[\p{L}\p{N}]/u.test(local) ? local : null,
        descricao: evento.descricao?.trim() || null,
        realizado: jaPassou(evento, hoje),
        pedePresenca: evento.exigeConfirmacaoPresenca,
        resposta: respostas.get(evento.id) ?? null,
      };
    });

  return {
    proximos: itens.filter((item) => !item.realizado),
    realizados: itens.filter((item) => item.realizado).reverse(),
    recesso: recessoAtual
      ? {
          titulo: recessoAtual.titulo,
          ate: formatar(recessoAtual.dataFim ?? recessoAtual.dataInicio, {
            day: 'numeric',
            month: 'long',
          }),
        }
      : null,
  };
}

/** "hoje", "amanhã" ou "em 13 dias", contando dias de calendário. */
export function quandoSera(chave: string, hoje: string): string {
  const dias = Math.round((Date.parse(chave) - Date.parse(hoje)) / 86_400_000);
  if (dias <= 0) return 'hoje';
  return dias === 1 ? 'amanhã' : `em ${dias} dias`;
}

export function agruparPorMes(itens: ItemAgenda[]): { mes: string; itens: ItemAgenda[] }[] {
  const grupos: { mes: string; itens: ItemAgenda[] }[] = [];
  for (const item of itens) {
    const ultimo = grupos.at(-1);
    if (ultimo?.mes === item.mes) ultimo.itens.push(item);
    else grupos.push({ mes: item.mes, itens: [item] });
  }
  return grupos;
}

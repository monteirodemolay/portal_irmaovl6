import { READ_NOTIFICATION_RETENTION_DAYS, type Notification } from '@vl6/domain';
import { BRAZIL_TIME_ZONE } from '@vl6/shared';

/**
 * Montagem da Central de Notificações (docs/architecture/32). Funções
 * puras: separam as notificações em Para confirmar, Novas e Já vistas e
 * preparam o texto de cada item no servidor, sem depender do relógio do
 * aparelho.
 */

export interface ItemCentral {
  id: string;
  tipo: Notification['tipo'];
  titulo: string;
  mensagem: string;
  quando: string;
  urgente: boolean;
  acao: { href: string; rotulo: string } | null;
}

export interface AvisoEmVigor {
  id: string;
  titulo: string;
  descricao: string;
}

export interface CentralSeparada {
  paraConfirmar: ItemCentral[];
  novas: ItemCentral[];
  /** Avisos oficiais ativos que não chegaram como notificação ao Irmão. */
  emVigor: AvisoEmVigor[];
  vistas: ItemCentral[];
}

/** Id do Aviso oficial na chave da notificação (`announcement:{id}:user:{uid}`). */
function avisoDaChave(dedupeKey: string | null): string | null {
  const partes = dedupeKey?.split(':') ?? [];
  return partes[0] === 'announcement' && partes[1] ? partes[1] : null;
}

const MINUTO = 60 * 1000;
const HORA = 60 * MINUTO;

function diaEmSaoPaulo(data: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: BRAZIL_TIME_ZONE }).format(data);
}

/** "agora", "há 5 minutos", "há 2 horas", "ontem" ou "15 de dez.". */
export function quandoChegou(data: Date, agora: Date): string {
  const diferenca = agora.getTime() - data.getTime();
  if (diferenca < MINUTO) return 'agora';
  if (diferenca < HORA) {
    const minutos = Math.floor(diferenca / MINUTO);
    return `há ${minutos} ${minutos === 1 ? 'minuto' : 'minutos'}`;
  }
  if (diaEmSaoPaulo(data) === diaEmSaoPaulo(agora)) {
    const horas = Math.floor(diferenca / HORA);
    return `há ${horas} ${horas === 1 ? 'hora' : 'horas'}`;
  }
  const ontem = new Date(agora.getTime() - 24 * HORA);
  if (diaEmSaoPaulo(data) === diaEmSaoPaulo(ontem)) return 'ontem';
  return new Intl.DateTimeFormat('pt-BR', {
    day: 'numeric',
    month: 'short',
    timeZone: BRAZIL_TIME_ZONE,
  }).format(data);
}

/** Rótulo do botão pelo destino, quando o aviso não trouxe um próprio. */
function rotuloPeloDestino(href: string): string {
  if (href.startsWith('/portal/agenda')) return 'Ver na Agenda';
  if (href.startsWith('/acervo/biblioteca')) return 'Ver empréstimo';
  if (href.startsWith('/business')) return 'Abrir no VL6 Business';
  if (href.startsWith('/irmaos/configuracoes/termos')) return 'Ler o documento';
  return 'Abrir';
}

/**
 * Botão do item. Aviso que leva à própria Central não ganha botão (já está
 * aberto na tela).
 */
export function acaoDoAviso(
  notificacao: Pick<Notification, 'link' | 'actionLabel'>,
): ItemCentral['acao'] {
  // Avisos antigos apontavam para `/agenda`, que hoje só guarda os
  // compromissos particulares; a Agenda da Loja é `/portal/agenda`.
  const href = notificacao.link === '/agenda' ? '/portal/agenda' : notificacao.link;
  if (!href) return null;
  if (
    href === '/avisos' ||
    href.startsWith('/portal/avisos') ||
    href.includes('/teste-irmao/avisos')
  )
    return null;
  const rotulo =
    notificacao.actionLabel && notificacao.actionLabel !== 'Estou ciente'
      ? notificacao.actionLabel
      : rotuloPeloDestino(href);
  return { href, rotulo };
}

function paraItem(notificacao: Notification, agora: Date): ItemCentral {
  return {
    id: notificacao.id,
    tipo: notificacao.tipo,
    titulo: notificacao.titulo,
    mensagem: notificacao.mensagem,
    quando: quandoChegou(notificacao.createdAt, agora),
    urgente: notificacao.priority === 'urgent',
    acao: acaoDoAviso(notificacao),
  };
}

/**
 * Para confirmar: exige ciência e ainda não foi confirmada (fica no topo
 * até o "Estou ciente"). Novas: não lidas até esta abertura. Já vistas: o
 * resto que ainda não foi arquivado. Mais recentes primeiro em cada grupo.
 */
export function separarNotificacoes(
  notificacoes: Notification[],
  agora: Date,
  avisosAtivos: { id: string; titulo: string; descricao?: string | null }[] = [],
): CentralSeparada {
  const ativas = notificacoes
    .filter((n) => !n.archivedAt && !n.deletedAt)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  const pendeCiencia = (n: Notification) => n.requiresAcknowledgement && !n.acknowledgedAt;
  // Lida há mais de 15 dias já não aparece, mesmo antes de o job diário
  // arquivar (vale também para as lidas antes desta Central).
  const limiteLeitura = agora.getTime() - READ_NOTIFICATION_RETENTION_DAYS * 24 * HORA;
  const aindaVisivel = (n: Notification) => !n.readAt || n.readAt.getTime() >= limiteLeitura;
  // Aviso oficial ativo continua visível aqui (como na tela anterior),
  // sem repetir o que já chegou como notificação.
  const avisosNotificados = new Set(
    notificacoes.map((n) => avisoDaChave(n.dedupeKey)).filter(Boolean),
  );
  return {
    paraConfirmar: ativas.filter(pendeCiencia).map((n) => paraItem(n, agora)),
    novas: ativas.filter((n) => !pendeCiencia(n) && !n.lida).map((n) => paraItem(n, agora)),
    emVigor: avisosAtivos
      .filter((aviso) => !avisosNotificados.has(aviso.id))
      .map((aviso) => ({ id: aviso.id, titulo: aviso.titulo, descricao: aviso.descricao ?? '' })),
    vistas: ativas
      .filter((n) => !pendeCiencia(n) && n.lida && aindaVisivel(n))
      .map((n) => paraItem(n, agora)),
  };
}

/**
 * Regras da Central de Notificações enxuta (aprovadas por Luís em
 * 21/12/2026, docs/architecture/32-central-de-notificacoes.md): só avisa
 * o que pede atenção do Irmão. Funções puras, sem acesso a banco, para
 * os gatilhos e os testes usarem a mesma regra.
 */

const DIA_MS = 24 * 60 * 60 * 1000;

/** Mudança ou cancelamento só avisa quando o evento é nos próximos 30 dias. */
export const JANELA_AVISO_EVENTO_DIAS = 30;

/** Tipos de evento que nunca geram o lembrete "é hoje". */
const SEM_LEMBRETE_DO_DIA = new Set(['aniversario', 'recesso']);

/**
 * Situações do empréstimo da Biblioteca que pedem ação do Irmão:
 * liberado para retirar, recusado e atrasado. Solicitado, retirado,
 * devolvido e cancelado não avisam (a reserva liberada por prazo tem
 * aviso próprio no job diário).
 */
const SITUACOES_DE_EMPRESTIMO_QUE_AVISAM = new Set(['aprovado', 'recusado', 'atrasado']);

/** Verdadeiro se alguma das datas cai entre agora e daqui a 30 dias. */
export function eventoNaJanelaDeAviso(datas: Date[], agora: Date): boolean {
  const fim = agora.getTime() + JANELA_AVISO_EVENTO_DIAS * DIA_MS;
  return datas.some((data) => data.getTime() >= agora.getTime() && data.getTime() <= fim);
}

/** "É hoje" só para Sessões e eventos de presença indispensável. */
export function eventoMereceLembreteDoDia(evento: {
  tipo: string;
  exigeConfirmacaoPresenca: boolean;
}): boolean {
  if (SEM_LEMBRETE_DO_DIA.has(evento.tipo)) return false;
  return evento.tipo === 'sessao' || evento.exigeConfirmacaoPresenca;
}

export function situacaoDeEmprestimoAvisa(situacao: string): boolean {
  return SITUACOES_DE_EMPRESTIMO_QUE_AVISAM.has(situacao);
}

/** Texto curto do aviso de cada situação que avisa. */
export function avisoDeSituacaoDeEmprestimo(situacao: string): { titulo: string; mensagem: string } {
  if (situacao === 'aprovado') {
    return {
      titulo: 'Livro liberado para retirada',
      mensagem: 'Seu pedido foi aprovado. Combine a retirada com o Bibliotecário.',
    };
  }
  if (situacao === 'recusado') {
    return {
      titulo: 'Pedido de empréstimo recusado',
      mensagem: 'O Bibliotecário não pôde atender este pedido.',
    };
  }
  return {
    titulo: 'Livro com devolução atrasada',
    mensagem: 'O prazo de devolução terminou. Combine a devolução com o Bibliotecário.',
  };
}

/**
 * Limpeza única de 21/12/2026: reconhece, pelo título, as notificações
 * antigas dos tipos que deixaram de existir (evento novo, aviso repetido
 * do Google, "é hoje" antigo, Novidade no Acervo, notícia importada sem
 * problema e mudanças de empréstimo que não pedem ação).
 */
export function notificacaoDeTipoCortado(n: { tipo: string; titulo: string }): boolean {
  const t = n.titulo;
  if (n.tipo === 'event') {
    return (
      t.startsWith('Novo(a) ') || t === 'Novo evento na Agenda da Loja' || t.startsWith('Lembrete: ')
    );
  }
  if (n.tipo === 'acervo') {
    return (
      t.startsWith('Novidade no Acervo: ') ||
      t === 'Empréstimo registrado' ||
      t === 'Empréstimo devolvido' ||
      /^Empréstimo (solicitado|aprovado|retirado|devolvido|recusado|cancelado|atrasado)$/.test(t)
    );
  }
  if (n.tipo === 'news') return t === 'Notícia do site VL6 publicada no Portal';
  return false;
}

/**
 * Legado da família (21/12/2026): laço entre dois Irmãos cadastrado por um
 * deles avisa só o Irmão citado, para confirmar ou excluir. Laço com
 * familiar de fora do Portal não avisa ninguém. Devolve o id do Irmão a
 * avisar, ou `null`.
 */
export function irmaoAAvisarDoLaco(laco: {
  fromKind: string;
  fromId: string;
  toKind: string;
  toId: string;
  confirmationStatus: string;
  quemCadastrouMemberId: string;
}): string | null {
  if (laco.confirmationStatus !== 'pending') return null;
  if (laco.fromKind !== 'member' || laco.toKind !== 'member') return null;
  if (laco.fromId === laco.quemCadastrouMemberId) return laco.toId;
  if (laco.toId === laco.quemCadastrouMemberId) return laco.fromId;
  return null;
}

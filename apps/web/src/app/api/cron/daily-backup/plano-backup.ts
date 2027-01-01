/**
 * Plano do backup diário (pedido de Luís, 20/12/2026, para o banco não
 * passar da cota grátis): cópia completa só aos domingos e, nos outros
 * dias, só o que mudou desde a véspera. Auditoria e notificações entram
 * sempre só com os últimos 7 dias. Nada aqui apaga backup já feito.
 */

/** Campo de data que diz quando cada documento mudou pela última vez. */
export const CAMPO_DE_ALTERACAO: Record<string, string> = {
  auditLogs: 'timestamp',
  notifications: 'createdAt',
  legalDocumentVersions: 'publicadoEm',
  legalDocumentAcceptances: 'aceitoEm',
  publicationConsents: 'acceptedAt',
  constellationViewRevisions: 'createdAt',
  knowledgeAttempts: 'createdAt',
};

/**
 * Coleções pequenas em que o documento não guarda data de alteração que o
 * banco consiga comparar: vão inteiras em toda cópia, para nada se perder.
 */
export const COLECOES_SEM_DATA = new Set(['businessStats', 'celebracaoMensagensV1']);

/** Coleções que, mesmo na cópia completa, levam só os últimos dias. */
export const COLECOES_SO_RECENTES = new Set(['auditLogs', 'notifications']);

export const DIAS_RECENTES = 7;

/**
 * Margem sobre as 24 horas: o cron da Vercel pode atrasar alguns minutos
 * e uma alteração perto da virada não pode cair entre duas cópias.
 */
export const HORAS_DA_COPIA_DE_ALTERACOES = 26;

export type TipoDeBackup = 'completo' | 'alteracoes';

export interface PlanoDeColecao {
  colecao: string;
  /** Sem `desde`, lê a coleção inteira. */
  campo: string;
  desde: Date | null;
}

export interface PlanoDeBackup {
  tipo: TipoDeBackup;
  colecoes: PlanoDeColecao[];
}

export function campoDeAlteracao(colecao: string): string {
  return CAMPO_DE_ALTERACAO[colecao] ?? 'updatedAt';
}

/**
 * Domingo (no horário de Brasília) ou pedido manual fazem a cópia
 * completa; os demais dias copiam só as alterações.
 */
export function planejarBackup(
  colecoes: readonly string[],
  agora: Date,
  forcarCompleto = false,
): PlanoDeBackup {
  // O cron roda às 6h UTC (3h em Brasília): o dia da semana é o mesmo.
  const diaEmBrasilia = new Date(agora.getTime() - 3 * 60 * 60 * 1000).getUTCDay();
  const tipo: TipoDeBackup = forcarCompleto || diaEmBrasilia === 0 ? 'completo' : 'alteracoes';
  const recentes = new Date(agora.getTime() - DIAS_RECENTES * 24 * 60 * 60 * 1000);
  const alteracoes = new Date(agora.getTime() - HORAS_DA_COPIA_DE_ALTERACOES * 60 * 60 * 1000);

  return {
    tipo,
    colecoes: colecoes.map((colecao) => {
      const campo = campoDeAlteracao(colecao);
      if (COLECOES_SEM_DATA.has(colecao)) return { colecao, campo, desde: null };
      if (tipo === 'alteracoes') return { colecao, campo, desde: alteracoes };
      return { colecao, campo, desde: COLECOES_SO_RECENTES.has(colecao) ? recentes : null };
    }),
  };
}

export function nomeDoArquivo(tipo: TipoDeBackup, dia: string): string {
  return tipo === 'completo' ? `backup-portal-${dia}.zip` : `backup-portal-${dia}-alteracoes.zip`;
}

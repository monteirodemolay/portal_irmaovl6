export type AuditAction =
  | 'create'
  | 'update'
  | 'delete'
  | 'restore'
  | 'login'
  | 'permission_change'
  // Fluxo de cadastro assistido da Central VL6 (Fase 2, docs/architecture) —
  // eventos nomeados explicitamente pedidos pelo requisito de auditoria,
  // gravados via `RecordAuditEntryUseCase` (mesmo mecanismo, união apenas
  // estendida — não é um log paralelo).
  | 'member_profile_assisted_started'
  | 'member_profile_assisted_updated'
  | 'member_profile_consent_recorded'
  | 'member_profile_blocks_published'
  | 'member_profile_consent_revoked'
  // Sistema de versionamento de Termos de Uso/Política de Privacidade
  // (docs/legal/04-sistema-de-versionamento.md) — publicação de nova
  // versão. O aceite em si não gera entrada aqui: `legalDocumentAcceptances`
  // já é, por natureza, um log append-only equivalente (mesmo padrão de
  // `publicationConsents`, que também não duplica cada aceite self-service
  // em `auditLogs`).
  | 'legal_document_version_published'
  // Exportação do relatório de Irmãos: registra quem exportou, formato,
  // filtros e quantidade; nunca os dados exportados (auditoria 18/12/2026, C1).
  | 'member_report_exported';

/**
 * Registro de auditoria — imutável e append-only, por isso NÃO estende
 * `BaseEntity` (sem soft delete, sem `updatedAt/updatedBy`: nunca se altera
 * depois de gravado). Ver docs/architecture/03-modelo-dados.md §3.2 e
 * docs/architecture/06-regras-negocio.md §6.7.
 */
export interface AuditLog {
  id: string;
  tenantId: string;
  entidade: string;
  entidadeId: string;
  acao: AuditAction;
  usuarioId: string;
  ip: string | null;
  dispositivo: string | null;
  /** Tela (endereço) de onde a ação partiu, quando se sabe. */
  tela?: string | null;
  valorAnterior: unknown;
  valorNovo: unknown;
  timestamp: Date;
}

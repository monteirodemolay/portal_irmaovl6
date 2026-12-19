import type { PageRequest, PageResult } from '../../../shared/pagination';
import type { AuditLog } from '../entities/audit-log.entity';

export interface AuditLogFilters {
  tenantId: string;
  entidade?: string;
  entidadeId?: string;
  /** Quem fez (filtrado depois da leitura, sem índice próprio). */
  usuarioId?: string;
  acao?: string;
  /** Período, pelo `timestamp`. */
  desde?: Date;
  ate?: Date;
}

export interface IAuditLogRepository {
  /** Único método de escrita — nunca update/delete (registro imutável). */
  append(entry: AuditLog): Promise<void>;
  search(filters: AuditLogFilters, page: PageRequest): Promise<PageResult<AuditLog>>;
  /** Apaga registros anteriores à data (prazo de guarda); devolve quantos. */
  purgeBefore?(tenantId: string, antes: Date, max: number): Promise<number>;
}

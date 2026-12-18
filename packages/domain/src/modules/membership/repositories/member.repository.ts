import type { MemberSituationStatus } from '@vl6/shared';
import type { PageRequest, PageResult } from '../../../shared/pagination';
import type { Member } from '../entities/member.entity';

export interface MemberSearchFilters {
  tenantId: string;
  nome?: string;
  grau?: string;
  situacao?: string;
  cidade?: string;
  cim?: string;
  /** Só a tela administrativa da conta teste pede explicitamente. */
  incluirContaTeste?: boolean;
}

export interface UnclaimedMember {
  id: string;
  nomeCompleto: string;
}

export interface IMemberRepository {
  findById(id: string): Promise<Member | null>;
  findByUserId(tenantId: string, userId: string): Promise<Member | null>;
  existsByCim(tenantId: string, cim: string): Promise<boolean>;
  /** Só id+nome — lista pública exibida sem login em "Reivindicar meu cadastro". */
  findUnclaimedByTenant(tenantId: string): Promise<UnclaimedMember[]>;
  search(filters: MemberSearchFilters, page: PageRequest): Promise<PageResult<Member>>;
  /** Total de Irmãos cadastrados (não excluídos) — usado pelo Painel administrativo. */
  countByTenant(tenantId: string): Promise<number>;
  /** Irmãos numa situação específica (ex.: "ativo") — usado pelo Painel administrativo. */
  countBySituacao(tenantId: string, situacao: MemberSituationStatus): Promise<number>;
  create(member: Member): Promise<void>;
  update(member: Member): Promise<void>;
}

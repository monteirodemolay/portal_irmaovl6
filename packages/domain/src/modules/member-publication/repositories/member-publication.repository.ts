import type { MemberPublication } from '../entities/member-publication.entity';

export interface IMemberPublicationRepository {
  findById(id: string): Promise<MemberPublication | null>;
  findBySlug(tenantId: string, slug: string): Promise<MemberPublication | null>;
  /** Todas as publicações não excluídas da Loja (só igualdades, sem índice composto). */
  listByTenant(tenantId: string): Promise<MemberPublication[]>;
  /** Onde o Irmão é autor ou coautor. */
  listByMember(tenantId: string, memberId: string): Promise<MemberPublication[]>;
  create(publication: MemberPublication): Promise<void>;
  update(publication: MemberPublication): Promise<void>;
}

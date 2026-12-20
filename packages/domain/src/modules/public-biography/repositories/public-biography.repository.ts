import type { PublicBiography } from '../entities/public-biography.entity';

export interface IPublicBiographyRepository {
  findByMemberId(tenantId: string, memberId: string): Promise<PublicBiography | null>;
  listByTenant(tenantId: string): Promise<PublicBiography[]>;
  findById(id: string): Promise<PublicBiography | null>;
  create(biography: PublicBiography): Promise<void>;
  update(biography: PublicBiography): Promise<void>;
}

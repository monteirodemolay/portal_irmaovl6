import type { BiographyFamilySubmission } from '../entities/biography-family-submission.entity';

export interface IBiographyFamilySubmissionRepository {
  findById(id: string): Promise<BiographyFamilySubmission | null>;
  findByTokenHash(tokenHash: string): Promise<BiographyFamilySubmission | null>;
  listByMemberId(tenantId: string, memberId: string): Promise<BiographyFamilySubmission[]>;
  listByTenant(tenantId: string): Promise<BiographyFamilySubmission[]>;
  create(submission: BiographyFamilySubmission): Promise<void>;
  update(submission: BiographyFamilySubmission): Promise<void>;
}

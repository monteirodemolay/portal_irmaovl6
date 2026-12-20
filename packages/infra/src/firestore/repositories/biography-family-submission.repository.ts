import type { Firestore } from 'firebase-admin/firestore';
import type { BiographyFamilySubmission, IBiographyFamilySubmissionRepository } from '@vl6/domain';
import { createEntityConverter } from '../converters/entity.converter';

const COLLECTION = 'biographyFamilySubmissions';

/** Links da família para a memória de um Irmão que partiu (só o hash do código). */
export class FirestoreBiographyFamilySubmissionRepository implements IBiographyFamilySubmissionRepository {
  private readonly collection;

  constructor(private readonly db: Firestore) {
    this.collection = db
      .collection(COLLECTION)
      .withConverter(createEntityConverter<BiographyFamilySubmission>());
  }

  async findById(id: string): Promise<BiographyFamilySubmission | null> {
    const snap = await this.collection.doc(id).get();
    return snap.exists ? snap.data()! : null;
  }

  async findByTokenHash(tokenHash: string): Promise<BiographyFamilySubmission | null> {
    const snap = await this.collection.where('tokenHash', '==', tokenHash).limit(1).get();
    return snap.empty ? null : snap.docs[0]!.data();
  }

  async listByMemberId(tenantId: string, memberId: string): Promise<BiographyFamilySubmission[]> {
    const snap = await this.collection
      .where('tenantId', '==', tenantId)
      .where('memberId', '==', memberId)
      .get();
    return snap.docs
      .map((doc) => doc.data())
      .filter((item) => !item.deletedAt)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async listByTenant(tenantId: string): Promise<BiographyFamilySubmission[]> {
    const snap = await this.collection.where('tenantId', '==', tenantId).get();
    return snap.docs
      .map((doc) => doc.data())
      .filter((item) => !item.deletedAt)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async create(submission: BiographyFamilySubmission): Promise<void> {
    await this.collection.doc(submission.id).set(submission);
  }

  async update(submission: BiographyFamilySubmission): Promise<void> {
    await this.collection.doc(submission.id).set(submission);
  }
}

import type { Firestore } from 'firebase-admin/firestore';
import type { IPublicBiographyRepository, PublicBiography } from '@vl6/domain';
import { createEntityConverter } from '../converters/entity.converter';

const COLLECTION = 'publicBiographies';

/** Biografia pública de cada Mestre Instalado (um documento por Irmão, id = memberId). */
export class FirestorePublicBiographyRepository implements IPublicBiographyRepository {
  private readonly collection;

  constructor(private readonly db: Firestore) {
    this.collection = db
      .collection(COLLECTION)
      .withConverter(createEntityConverter<PublicBiography>());
  }

  async findById(id: string): Promise<PublicBiography | null> {
    const snap = await this.collection.doc(id).get();
    return snap.exists ? snap.data()! : null;
  }

  async findByMemberId(tenantId: string, memberId: string): Promise<PublicBiography | null> {
    const bio = await this.findById(memberId);
    return bio && bio.tenantId === tenantId && !bio.deletedAt ? bio : null;
  }

  async listByTenant(tenantId: string): Promise<PublicBiography[]> {
    // Só igualdades: não precisa de índice composto.
    const snap = await this.collection
      .where('tenantId', '==', tenantId)
      .where('deletedAt', '==', null)
      .get();
    return snap.docs.map((doc) => doc.data());
  }

  async create(biography: PublicBiography): Promise<void> {
    await this.collection.doc(biography.id).set(biography);
  }

  async update(biography: PublicBiography): Promise<void> {
    await this.collection.doc(biography.id).set(biography);
  }
}

import type { Firestore } from 'firebase-admin/firestore';
import type { EventLocation, IEventLocationRepository } from '@vl6/domain';
import { createEntityConverter } from '../converters/entity.converter';

const COLLECTION = 'eventLocations';

/** Locais dos eventos (lista do cadastro de eventos). */
export class FirestoreEventLocationRepository implements IEventLocationRepository {
  private readonly collection;

  constructor(private readonly db: Firestore) {
    this.collection = db
      .collection(COLLECTION)
      .withConverter(createEntityConverter<EventLocation>());
  }

  async findById(id: string): Promise<EventLocation | null> {
    const snap = await this.collection.doc(id).get();
    return snap.exists ? snap.data()! : null;
  }

  async listByTenant(tenantId: string): Promise<EventLocation[]> {
    // Só igualdades: não precisa de índice composto. A ordem é feita no caso de uso.
    const snap = await this.collection
      .where('tenantId', '==', tenantId)
      .where('deletedAt', '==', null)
      .get();
    return snap.docs.map((doc) => doc.data());
  }

  async create(location: EventLocation): Promise<void> {
    await this.collection.doc(location.id).set(location);
  }

  async update(location: EventLocation): Promise<void> {
    await this.collection.doc(location.id).set(location);
  }
}

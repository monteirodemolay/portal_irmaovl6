import type { Firestore } from 'firebase-admin/firestore';
import type { IUserRepository, User, UserListOptions } from '@vl6/domain';
import { createEntityConverter } from '../converters/entity.converter';

const COLLECTION = 'users';

export class FirestoreUserRepository implements IUserRepository {
  private readonly collection;

  constructor(private readonly db: Firestore) {
    this.collection = db
      .collection(COLLECTION)
      .withConverter(createEntityConverter<User>(['ultimoLogin']));
  }

  async findById(uid: string): Promise<User | null> {
    const snap = await this.collection.doc(uid).get();
    return snap.exists ? snap.data()! : null;
  }

  async findByEmail(tenantId: string, email: string): Promise<User | null> {
    const snap = await this.collection
      .where('tenantId', '==', tenantId)
      .where('email', '==', email)
      .limit(1)
      .get();
    return snap.empty ? null : snap.docs[0]!.data();
  }

  async listByTenant(tenantId: string, options?: UserListOptions): Promise<User[]> {
    const snap = await this.collection.where('tenantId', '==', tenantId).get();
    const users = snap.docs.map((doc) => doc.data());
    // Invisível por padrão: listas, contagens e notificações em massa não
    // enxergam a conta técnica. Só a tela dela pede explicitamente.
    return options?.incluirContaTeste ? users : users.filter((user) => user.contaTeste !== true);
  }

  async countByTenant(tenantId: string, options?: UserListOptions): Promise<number> {
    if (options?.incluirContaTeste) {
      const snap = await this.collection.where('tenantId', '==', tenantId).count().get();
      return snap.data().count;
    }
    const users = await this.listByTenant(tenantId);
    return users.length;
  }

  async create(user: User): Promise<void> {
    await this.collection.doc(user.id).set(user);
  }

  async update(user: User): Promise<void> {
    await this.collection.doc(user.id).set(user);
  }

  async delete(uid: string): Promise<void> {
    await this.collection.doc(uid).delete();
  }
}

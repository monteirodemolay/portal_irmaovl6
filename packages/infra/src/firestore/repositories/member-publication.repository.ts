import type { Firestore } from 'firebase-admin/firestore';
import type { IMemberPublicationRepository, MemberPublication } from '@vl6/domain';
import { createEntityConverter } from '../converters/entity.converter';

const COLLECTION = 'memberPublications';

/** Datas dentro de `site` voltam do Firestore como Timestamp: vira Date. */
function revive(pub: MemberPublication): MemberPublication {
  const asDate = (v: unknown): Date | null =>
    v instanceof Date
      ? v
      : v && typeof (v as { toDate?: unknown }).toDate === 'function'
        ? (v as { toDate: () => Date }).toDate()
        : null;
  return {
    ...pub,
    site: {
      ...pub.site,
      pedidoEm: asDate(pub.site?.pedidoEm),
      decididoEm: asDate(pub.site?.decididoEm),
    },
  };
}

/**
 * Publicações dos Irmãos (docs/architecture/33-publicacoes-dos-irmaos.md).
 * Só consultas de igualdade ou `array-contains` sozinho, para não pedir
 * índice composto; o resto é filtrado em memória.
 */
export class FirestoreMemberPublicationRepository implements IMemberPublicationRepository {
  private readonly collection;

  constructor(private readonly db: Firestore) {
    this.collection = db
      .collection(COLLECTION)
      .withConverter(createEntityConverter<MemberPublication>(['publicadoEm']));
  }

  async findById(id: string): Promise<MemberPublication | null> {
    const snap = await this.collection.doc(id).get();
    return snap.exists ? revive(snap.data()!) : null;
  }

  async findBySlug(tenantId: string, slug: string): Promise<MemberPublication | null> {
    const snap = await this.collection
      .where('tenantId', '==', tenantId)
      .where('slug', '==', slug)
      .where('deletedAt', '==', null)
      .limit(1)
      .get();
    return snap.empty ? null : revive(snap.docs[0]!.data());
  }

  async listByTenant(tenantId: string): Promise<MemberPublication[]> {
    const snap = await this.collection
      .where('tenantId', '==', tenantId)
      .where('deletedAt', '==', null)
      .get();
    return snap.docs.map((doc) => revive(doc.data()));
  }

  async listByMember(tenantId: string, memberId: string): Promise<MemberPublication[]> {
    const [autor, coautor] = await Promise.all([
      this.collection
        .where('tenantId', '==', tenantId)
        .where('autorMemberId', '==', memberId)
        .where('deletedAt', '==', null)
        .get(),
      this.collection.where('coautoresMemberIds', 'array-contains', memberId).get(),
    ]);
    const mapa = new Map<string, MemberPublication>();
    for (const doc of [...autor.docs, ...coautor.docs]) {
      const pub = revive(doc.data());
      if (pub.tenantId === tenantId && !pub.deletedAt) mapa.set(pub.id, pub);
    }
    return [...mapa.values()];
  }

  async create(publication: MemberPublication): Promise<void> {
    await this.collection.doc(publication.id).set(publication);
  }

  async update(publication: MemberPublication): Promise<void> {
    await this.collection.doc(publication.id).set(publication);
  }
}

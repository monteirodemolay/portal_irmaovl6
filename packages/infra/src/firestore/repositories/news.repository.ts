import { FieldValue, type Firestore, type Query } from 'firebase-admin/firestore';
import type { INewsRepository, News, PageRequest, PageResult } from '@vl6/domain';
import { buscarPorAcontecimentos } from '../por-acontecimentos';
import { createEntityConverter } from '../converters/entity.converter';
import { paginateInMemory } from '../paginate-in-memory';

const COLLECTION = 'news';
const DATE_FIELDS = ['dataPublicacao', 'wixSyncedAt', 'publicarEm'] as const;

export class FirestoreNewsRepository implements INewsRepository {
  private readonly collection;

  constructor(private readonly db: Firestore) {
    this.collection = db
      .collection(COLLECTION)
      .withConverter(createEntityConverter<News>(DATE_FIELDS));
  }

  async listByEventIds(tenantId: string, eventIds: string[]): Promise<News[]> {
    return buscarPorAcontecimentos(this.collection, tenantId, eventIds);
  }

  async findById(id: string): Promise<News | null> {
    const snap = await this.collection.doc(id).get();
    return snap.exists ? snap.data()! : null;
  }

  async findPublishedBySlug(tenantId: string, slug: string): Promise<News | null> {
    const snap = await this.collection
      .where('tenantId', '==', tenantId)
      .where('slug', '==', slug)
      .where('publicado', '==', true)
      .limit(1)
      .get();
    return snap.empty ? null : snap.docs[0]!.data();
  }

  async existsBySlug(tenantId: string, slug: string): Promise<boolean> {
    const snap = await this.collection
      .where('tenantId', '==', tenantId)
      .where('slug', '==', slug)
      .limit(1)
      .get();
    return !snap.empty;
  }

  async listPublished(tenantId: string, page: PageRequest): Promise<PageResult<News>> {
    const query = this.collection
      .where('tenantId', '==', tenantId)
      .where('publicado', '==', true)
      .where('deletedAt', '==', null)
      .orderBy('dataPublicacao', 'desc');
    return this.paginate(query, page);
  }

  async listAll(tenantId: string, page: PageRequest): Promise<PageResult<News>> {
    const query = this.collection
      .where('tenantId', '==', tenantId)
      .where('deletedAt', '==', null)
      .orderBy('createdAt', 'desc');
    return this.paginate(query, page);
  }

  async listUnpublished(tenantId: string): Promise<News[]> {
    // Só igualdades: o Firestore atende com os índices simples, sem índice
    // composto novo. Lê os rascunhos, não as centenas de publicadas.
    const snap = await this.collection
      .where('tenantId', '==', tenantId)
      .where('publicado', '==', false)
      .where('deletedAt', '==', null)
      .get();
    return snap.docs.map((doc) => doc.data());
  }

  async listParaBiografias(tenantId: string): Promise<News[]> {
    // Um campo só na consulta: usa o índice simples, sem índice composto novo.
    const snap = await this.collection.where('biografiaDe', '>', '').get();
    return snap.docs
      .map((doc) => doc.data())
      .filter((news) => news.tenantId === tenantId && news.publicado && !news.deletedAt);
  }

  async listConcluded(tenantId: string, page: PageRequest): Promise<PageResult<News>> {
    // Sem critério natural de conclusão — só notícias excluídas (registro).
    const snap = await this.collection
      .where('tenantId', '==', tenantId)
      .where('deletedAt', '!=', null)
      .get();
    const items = snap.docs
      .map((doc) => doc.data())
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
    return paginateInMemory(items, page);
  }

  private async paginate(query: Query<News>, page: PageRequest): Promise<PageResult<News>> {
    let paged = query;
    if (page.cursor) {
      const cursorDoc = await this.collection.doc(page.cursor).get();
      if (cursorDoc.exists) paged = paged.startAfter(cursorDoc);
    }
    const snap = await paged.limit(page.limit + 1).get();
    const docs = snap.docs.slice(0, page.limit);
    const hasMore = snap.docs.length > page.limit;
    return {
      items: docs.map((doc) => doc.data()),
      nextCursor: hasMore ? (docs.at(-1)?.id ?? null) : null,
      hasMore,
    };
  }

  async create(news: News): Promise<void> {
    await this.collection.doc(news.id).set(news);
  }

  async update(news: News): Promise<void> {
    await this.collection.doc(news.id).set(news);
  }

  async incrementViews(id: string): Promise<void> {
    await this.db
      .collection(COLLECTION)
      .doc(id)
      .update({
        contagemVisualizacoes: FieldValue.increment(1),
      });
  }

  async hardDelete(id: string): Promise<void> {
    await this.collection.doc(id).delete();
  }
}

import { FieldValue, type Firestore } from 'firebase-admin/firestore';
import type {
  BaseEntity,
  BusinessMonthlyStats,
  BusinessStatKey,
  IBusinessCrudRepository,
  IBusinessStatsRepository,
} from '@vl6/domain';
import { createEntityConverter } from '../converters/entity.converter';

/**
 * Coleções do VL6 Business. Consultas só por `tenantId` (índice simples
 * automático) e filtro em memória: as listas são pequenas e o plano
 * gratuito do Firestore pesa por leitura, não por filtro.
 */
export const BUSINESS_COLLECTIONS = {
  pages: 'businessPages',
  activities: 'businessActivities',
  jobs: 'businessJobs',
  applications: 'businessApplications',
  resumes: 'businessResumes',
  reports: 'businessReports',
  categories: 'businessCategories',
  stats: 'businessStats',
} as const;

export class FirestoreBusinessCrudRepository<
  T extends BaseEntity,
> implements IBusinessCrudRepository<T> {
  private readonly collection;

  constructor(db: Firestore, name: string, extraDateFields: readonly (keyof T)[] = []) {
    this.collection = db.collection(name).withConverter(createEntityConverter<T>(extraDateFields));
  }

  async findById(id: string): Promise<T | null> {
    const snap = await this.collection.doc(id).get();
    return snap.exists ? snap.data()! : null;
  }

  async listByTenant(tenantId: string): Promise<T[]> {
    const snap = await this.collection.where('tenantId', '==', tenantId).get();
    return snap.docs.map((doc) => doc.data());
  }

  async save(entity: T): Promise<void> {
    await this.collection.doc(entity.id).set(entity);
  }

  /** Para `withAudit`: mesmo contrato dos demais repositórios auditados. */
  async create(entity: T): Promise<void> {
    await this.save(entity);
  }

  async update(entity: T): Promise<void> {
    await this.save(entity);
  }
}

export class FirestoreBusinessStatsRepository implements IBusinessStatsRepository {
  constructor(private readonly db: Firestore) {}

  private doc(pageId: string, mes: string) {
    return this.db.collection(BUSINESS_COLLECTIONS.stats).doc(`${pageId}_${mes}`);
  }

  async increment(
    tenantId: string,
    pageId: string,
    mes: string,
    key: BusinessStatKey,
  ): Promise<void> {
    await this.doc(pageId, mes).set(
      { tenantId, pageId, mes, [key]: FieldValue.increment(1) },
      { merge: true },
    );
  }

  async listByPages(
    tenantId: string,
    pageIds: string[],
    mes: string,
  ): Promise<BusinessMonthlyStats[]> {
    if (pageIds.length === 0) return [];
    const refs = pageIds.map((id) => this.doc(id, mes));
    const snaps = await this.db.getAll(...refs);
    return snaps
      .filter((s) => s.exists && s.get('tenantId') === tenantId)
      .map((s) => toStats(s.data()!));
  }

  async totalsByMonth(tenantId: string, mes: string): Promise<BusinessMonthlyStats[]> {
    const snap = await this.db
      .collection(BUSINESS_COLLECTIONS.stats)
      .where('tenantId', '==', tenantId)
      .where('mes', '==', mes)
      .get();
    return snap.docs.map((d) => toStats(d.data()));
  }
}

function toStats(data: Record<string, unknown>): BusinessMonthlyStats {
  const n = (v: unknown) => (typeof v === 'number' ? v : 0);
  return {
    pageId: String(data.pageId ?? ''),
    mes: String(data.mes ?? ''),
    visitas: n(data.visitas),
    mensagens: n(data.mensagens),
    whatsapp: n(data.whatsapp),
    beneficios: n(data.beneficios),
    usos: n(data.usos),
  };
}

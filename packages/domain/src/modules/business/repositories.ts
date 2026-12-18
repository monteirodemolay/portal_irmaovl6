import type {
  BusinessActivity,
  BusinessApplication,
  BusinessCategory,
  BusinessJob,
  BusinessMonthlyStats,
  BusinessPage,
  BusinessReport,
  BusinessResume,
  BusinessStatKey,
} from './entities';

/** Repositório simples por tenant; as listas são pequenas e filtradas em memória. */
export interface IBusinessCrudRepository<T> {
  findById(id: string): Promise<T | null>;
  listByTenant(tenantId: string): Promise<T[]>;
  save(entity: T): Promise<void>;
}

export type IBusinessPageRepository = IBusinessCrudRepository<BusinessPage>;
export type IBusinessActivityRepository = IBusinessCrudRepository<BusinessActivity>;
export type IBusinessJobRepository = IBusinessCrudRepository<BusinessJob>;
export type IBusinessApplicationRepository = IBusinessCrudRepository<BusinessApplication>;
export type IBusinessResumeRepository = IBusinessCrudRepository<BusinessResume>;
export type IBusinessReportRepository = IBusinessCrudRepository<BusinessReport>;
export type IBusinessCategoryRepository = IBusinessCrudRepository<BusinessCategory>;

export interface IBusinessStatsRepository {
  increment(tenantId: string, pageId: string, mes: string, key: BusinessStatKey): Promise<void>;
  listByPages(tenantId: string, pageIds: string[], mes: string): Promise<BusinessMonthlyStats[]>;
  totalsByMonth(tenantId: string, mes: string): Promise<BusinessMonthlyStats[]>;
}

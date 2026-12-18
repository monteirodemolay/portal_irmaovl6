import 'server-only';
import { revalidateTag, unstable_cache } from 'next/cache';
import type {
  BusinessActivity,
  BusinessCategory,
  BusinessJob,
  BusinessPage,
  BusinessResume,
} from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';

/**
 * Leitura do VL6 Business em uma foto só, guardada em cache por 5 minutos
 * e renovada a cada gravação (`invalidarBusiness`). O plano gratuito do
 * Firestore cobra por leitura: sem isso, cada visita leria todas as
 * páginas, atividades, vagas e currículos.
 */
export interface BusinessSnapshot {
  pages: BusinessPage[];
  activities: BusinessActivity[];
  jobs: BusinessJob[];
  resumes: BusinessResume[];
  categories: BusinessCategory[];
}

export interface IrmaoResumo {
  id: string;
  userId: string | null;
  nome: string;
  fotoUrl: string | null;
  grau: string;
  situacao: string;
  profissao: string | null;
  profissaoCbo: string | null;
  situacaoProfissional: 'ativo' | 'aposentado' | 'estudante' | null;
  whatsapp: string | null;
  telefone: string | null;
  email: string | null;
}

const DATE_FIELDS = new Set([
  'createdAt',
  'updatedAt',
  'deletedAt',
  'aceiteRegrasEm',
  'prazo',
  'encerradaEm',
  'autorizacaoConfirmadaEm',
  'venceEm',
  'resolvidaEm',
]);

function reviver<T>(lista: T[]): T[] {
  return lista.map((item) => {
    const saida: Record<string, unknown> = { ...(item as Record<string, unknown>) };
    for (const campo of DATE_FIELDS) {
      const valor = saida[campo];
      if (typeof valor === 'string') saida[campo] = new Date(valor);
    }
    return saida as T;
  });
}

export function businessTag(tenantId: string): string {
  return `business-${tenantId}`;
}

export function invalidarBusiness(tenantId: string): void {
  revalidateTag(businessTag(tenantId));
}

async function lerTudo(tenantId: string): Promise<BusinessSnapshot> {
  const repos = createServerContainer().businessRepositories;
  const [pages, activities, jobs, resumes, categories] = await Promise.all([
    repos.pages.listByTenant(tenantId),
    repos.activities.listByTenant(tenantId),
    repos.jobs.listByTenant(tenantId),
    repos.resumes.listByTenant(tenantId),
    repos.categories.listByTenant(tenantId),
  ]);
  return { pages, activities, jobs, resumes, categories };
}

export async function getBusinessSnapshot(tenantId: string): Promise<BusinessSnapshot> {
  const bruto = await unstable_cache(() => lerTudo(tenantId), ['business-snapshot', tenantId], {
    tags: [businessTag(tenantId)],
    revalidate: 300,
  })();
  return {
    pages: reviver(bruto.pages),
    activities: reviver(bruto.activities),
    jobs: reviver(bruto.jobs),
    resumes: reviver(bruto.resumes),
    categories: reviver(bruto.categories),
  };
}

async function lerIrmaos(tenantId: string): Promise<IrmaoResumo[]> {
  const { db } = createServerContainer();
  const snap = await db
    .collection('members')
    .where('tenantId', '==', tenantId)
    .where('deletedAt', '==', null)
    .select(
      'nomeCompleto',
      'fotoUrl',
      'grau',
      'situacao',
      'profissao',
      'profissaoCbo',
      'situacaoProfissional',
      'whatsapp',
      'telefone',
      'email',
      'userId',
      'contaTeste',
    )
    .get();
  return snap.docs
    .filter((d) => d.get('contaTeste') !== true)
    .map((d) => ({
      id: d.id,
      userId: (d.get('userId') as string | null) ?? null,
      nome: String(d.get('nomeCompleto') ?? ''),
      fotoUrl: (d.get('fotoUrl') as string | null) ?? null,
      grau: String(d.get('grau') ?? ''),
      situacao: String(d.get('situacao') ?? ''),
      profissao: (d.get('profissao') as string | null) ?? null,
      profissaoCbo: (d.get('profissaoCbo') as string | null) ?? null,
      situacaoProfissional:
        (d.get('situacaoProfissional') as IrmaoResumo['situacaoProfissional']) ?? null,
      whatsapp: (d.get('whatsapp') as string | null) ?? null,
      telefone: (d.get('telefone') as string | null) ?? null,
      email: (d.get('email') as string | null) ?? null,
    }))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

/** Nomes, fotos e contatos dos Irmãos, em cache de 10 minutos. */
export async function getIrmaosResumo(tenantId: string): Promise<IrmaoResumo[]> {
  return unstable_cache(() => lerIrmaos(tenantId), ['business-irmaos', tenantId], {
    tags: [businessTag(tenantId), `members-${tenantId}`],
    revalidate: 600,
  })();
}

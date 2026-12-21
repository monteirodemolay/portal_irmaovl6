import 'server-only';
import { unstable_cache } from 'next/cache';
import type { MemberPublication } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { TAG_PUBLICACOES_DO_PORTAL } from '@/lib/public-site/invalidar-site-publico';

function data(v: unknown): Date | null {
  if (!v) return null;
  const d = v instanceof Date ? v : new Date(v as string);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** O cache guarda JSON: as datas voltam como texto e viram Date aqui. */
function reviver(p: MemberPublication): MemberPublication {
  return {
    ...p,
    createdAt: data(p.createdAt) ?? new Date(0),
    updatedAt: data(p.updatedAt) ?? new Date(0),
    deletedAt: data(p.deletedAt),
    publicadoEm: data(p.publicadoEm),
    site: { ...p.site, pedidoEm: data(p.site.pedidoEm), decididoEm: data(p.site.decididoEm) },
  };
}

const carregar = unstable_cache(
  async (tenantId: string): Promise<MemberPublication[]> =>
    createServerContainer().repositories.memberPublication.listByTenant(tenantId),
  ['publicacoes-da-loja-v1'],
  { revalidate: 3600, tags: [TAG_PUBLICACOES_DO_PORTAL] },
);

/**
 * Todas as publicações da Loja, guardadas por uma hora (a cota diária do
 * Firestore pesa). Quem chama filtra pelo grau do visitante com as regras
 * do domínio; salvar ou decidir vence o cache na hora.
 */
export async function publicacoesDaLoja(tenantId: string): Promise<MemberPublication[]> {
  return (await carregar(tenantId)).map(reviver);
}

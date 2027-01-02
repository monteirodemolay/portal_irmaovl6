import 'server-only';
import { empresaAtual, type Member } from '@vl6/domain';
import type { ServerContainer } from '@vl6/infra';

/**
 * As colunas do relatório leem só o cadastro. A empresa vem de "Onde
 * trabalhou" (documento 41): os perfis só são lidos se a coluna foi pedida.
 */
export async function comEmpresaAtual(
  container: ServerContainer,
  tenantId: string,
  irmaos: Member[],
  colunas: { key: string }[],
): Promise<Member[]> {
  if (!colunas.some((c) => c.key === 'empresa')) return irmaos;
  const perfis = await container.repositories.memberCentralProfile.listByTenant(tenantId);
  const porIrmao = new Map(perfis.filter((p) => !p.deletedAt).map((p) => [p.memberId, p]));
  return irmaos.map((m) => ({ ...m, empresa: empresaAtual(m, porIrmao.get(m.id)) }));
}

import 'server-only';
import type { Member } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';

/** Todos os Irmãos não excluídos do tenant, em páginas de 100. */
export async function todosOsIrmaos(tenantId: string): Promise<Member[]> {
  const container = createServerContainer();
  const itens: Member[] = [];
  let cursor: string | undefined;
  for (let volta = 0; volta < 20; volta += 1) {
    const page = await container.repositories.member.search({ tenantId }, { cursor, limit: 100 });
    itens.push(...page.items.filter((m) => !m.deletedAt));
    if (!page.hasMore || !page.nextCursor) break;
    cursor = page.nextCursor;
  }
  return itens;
}

import 'server-only';
import type { BusinessActor } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import type { CurrentSession } from '@/lib/auth/get-current-session';

/** O Irmão logado, resolvido no servidor pelo `uid` da sessão. */
export async function resolverActor(session: CurrentSession): Promise<BusinessActor | null> {
  const container = createServerContainer();
  const tenantId = session.authContext.tenantId;
  const member =
    (await container.repositories.member.findByUserId(tenantId, session.user.id)) ??
    (await container.repositories.member.findByUserId(tenantId, session.authContext.uid));
  if (!member) return null;
  return { memberId: member.id, nome: member.nomeCompleto };
}

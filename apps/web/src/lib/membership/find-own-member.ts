import 'server-only';
import type { Member } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import type { CurrentSession } from '@/lib/auth/get-current-session';

/**
 * Cadastro (Member) do próprio Irmão logado. Primeiro pelo vínculo da
 * conta (`User.memberId`), o mesmo que a trava do Portal e o topo do
 * Site usam; depois pelo vínculo do cadastro (`Member.userId`). Conta
 * vinculada só de um dos lados continua reconhecida (conferência de
 * 20/12/2026: o Portal mostrava "Acesso ainda não vinculado" a quem tinha
 * o vínculo só na conta). Só o mesmo tenant da sessão vale.
 */
export async function findOwnMember(session: CurrentSession): Promise<Member | null> {
  const container = createServerContainer();
  const tenantId = session.authContext.tenantId;
  const seguro = async (carregar: () => Promise<Member | null>) => {
    try {
      return await carregar();
    } catch {
      return null;
    }
  };
  const memberId = session.user.memberId;
  if (memberId) {
    const porConta = await seguro(() => container.repositories.member.findById(memberId));
    if (porConta && porConta.tenantId === tenantId && porConta.deletedAt === null) return porConta;
  }
  return (
    (await seguro(() => container.repositories.member.findByUserId(tenantId, session.user.id))) ??
    (await seguro(() =>
      container.repositories.member.findByUserId(tenantId, session.authContext.uid),
    ))
  );
}

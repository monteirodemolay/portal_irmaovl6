import 'server-only';
import { createServerContainer } from '@vl6/infra';
import { normalizeNameForSearch } from '@vl6/shared';
import type { CurrentSession } from './get-current-session';
import { TEST_USER_EMAIL } from './test-user';

// Trava temporária autorizada por Luís em 17/12/2026: até concluir o
// Portal do Irmão, somente Luís, Dino e a conta técnica de teste do Irmão
// comum veem a área fechada em construção.
// Site público não passa por aqui. Destravar sem apagar nada: definir
// PORTAL_IRMAO_LIBERADO=1 na Vercel e redeployar, ou reverter o commit
// desta trava. Nenhum usuário é apagado, nenhuma senha é alterada e
// ninguém é notificado pela trava.
// Exceção autorizada por Luís em 19/12/2026: a página do link de
// confirmação de presença abre para qualquer Irmão logado, sem menu
// (ver presence-link-exception.ts e o layout de (member)).
const NOMES_AUTORIZADOS = new Set([
  normalizeNameForSearch('Luís Eduardo Monteiro Lima'),
  normalizeNameForSearch('Luis Eduardo Monteiro Lima'),
  normalizeNameForSearch('Dino Moraes'),
  normalizeNameForSearch('Dino Moraes de Sousa'),
]);

export const PORTAL_EM_APRIMORAMENTO_PATH = '/portal-em-aprimoramento';

export function portalConstructionLockEnabled(): boolean {
  return process.env.PORTAL_IRMAO_LIBERADO !== '1';
}

export async function canSeePortalUnderConstruction(session: CurrentSession): Promise<boolean> {
  if (!portalConstructionLockEnabled()) return true;
  try {
    const container = createServerContainer();
    const member =
      (session.user.memberId
        ? await container.repositories.member.findById(session.user.memberId)
        : null) ??
      (await container.repositories.member.findByUserId(
        session.authContext.tenantId,
        session.user.id,
      )) ??
      (await container.repositories.member.findByUserId(
        session.authContext.tenantId,
        session.authContext.uid,
      ));
    if (!member) return false;
    if (NOMES_AUTORIZADOS.has(normalizeNameForSearch(member.nomeCompleto))) return true;

    // Exceção estreita da conta de conferência pedida por Luís em
    // 18/12/2026. Não basta nome nem e-mail: User e Member precisam estar
    // marcados como teste, vinculados entre si, ativos e no papel comum
    // `membro`. Qualquer divergência mantém a trava fechada.
    if (
      session.user.contaTeste !== true ||
      member.contaTeste !== true ||
      session.user.email !== TEST_USER_EMAIL ||
      member.email !== TEST_USER_EMAIL ||
      session.user.memberId !== member.id ||
      member.userId !== session.user.id ||
      session.user.statusConta !== 'active' ||
      member.situacao !== 'ativo' ||
      member.deletedAt !== null ||
      session.role?.chave !== 'membro'
    ) {
      return false;
    }
    return true;
  } catch {
    // Falha ao conferir a trava não abre dado fechado.
    return false;
  }
}

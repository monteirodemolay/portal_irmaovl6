import { TERMINAL_MEMBER_SITUATION_STATUSES, type MemberSituationStatus } from '@vl6/shared';

/**
 * Situação terminal (falecido, desligado): a conta do Irmão não entra mais
 * na área fechada. O cadastro, a homenagem In Memoriam e o histórico ficam
 * preservados; a Administração pode reativar a conta se a situação for
 * corrigida (auditoria de 18/12/2026, A2).
 */
export function isTerminalMemberSituation(
  situacao: MemberSituationStatus | string | null | undefined,
): boolean {
  return (
    !!situacao &&
    (TERMINAL_MEMBER_SITUATION_STATUSES as readonly string[]).includes(situacao)
  );
}

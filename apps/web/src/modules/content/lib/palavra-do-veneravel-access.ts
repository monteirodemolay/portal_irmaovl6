import 'server-only';
import { hasPermission, type AuthContext } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';

export interface PalavraDoVeneravelAccess {
  podePublicar: boolean;
  /** Nome de quem assina, resolvido da Gestão vigente. */
  veneravelNome: string | null;
  /** Gestão vigente sem o prefixo, como "2026/2027". */
  gestaoNome: string | null;
}

/**
 * Quem pode usar o acesso próprio da Palavra do Venerável: o Venerável
 * Mestre da Gestão vigente, pelo cargo, ou a Administração da Loja, pela
 * permissão de notícias. A mesma regra é aplicada de novo no caso de uso
 * de publicação; aqui ela só decide o que a tela mostra.
 */
export async function resolvePalavraDoVeneravelAccess(
  authContext: AuthContext,
): Promise<PalavraDoVeneravelAccess> {
  const container = createServerContainer();
  const term = await container.repositories.boardTerm.findActive(authContext.tenantId);
  const gestaoNome = term ? term.nome.replace(/^gest[aã]o\s+/i, '').trim() : null;

  let veneravelNome: string | null = null;
  let ehVeneravel = false;
  if (term) {
    const assignment =
      await container.repositories.boardPositionAssignment.findByGestaoAndCargo(
        term.id,
        'veneravel_mestre',
      );
    if (assignment) {
      const member = await container.repositories.member.findById(assignment.memberId);
      if (member && member.tenantId === authContext.tenantId) {
        veneravelNome = member.nomeCompleto;
        ehVeneravel = member.situacao === 'ativo' && member.userId === authContext.uid;
      }
    }
  }

  return {
    podePublicar: ehVeneravel || hasPermission(authContext, 'news:manage'),
    veneravelNome,
    gestaoNome,
  };
}

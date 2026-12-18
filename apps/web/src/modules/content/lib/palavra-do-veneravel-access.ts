import 'server-only';
import { hasPermission, type AuthContext } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { getBoardPositionHierarchyRank, getBoardPositionLabel } from '@vl6/shared';

export interface PalavraAssinante {
  memberId: string;
  nome: string;
  cargo: string;
  cargoLabel: string;
  /** true para o Venerável Mestre; os demais assinam como substituto. */
  ehVeneravel: boolean;
}

export interface PalavraDoVeneravelAccess {
  podePublicar: boolean;
  /** Nome de quem assina, resolvido da Gestão vigente. */
  veneravelNome: string | null;
  /** Gestão vigente sem o prefixo, como "2026/2027". */
  gestaoNome: string | null;
  /**
   * Quem pode assinar, sempre da Gestão vigente: o Venerável Mestre e,
   * como substitutos selecionáveis na tela de publicação, os demais
   * integrantes da diretoria ativa. A assinatura é montada no servidor a
   * partir deste vínculo, nunca digitada à mão.
   */
  assinantes: PalavraAssinante[];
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
  const assinantes: PalavraAssinante[] = [];
  if (term) {
    const assignments =
      await container.repositories.boardPositionAssignment.listByGestao(term.id);
    const ordenados = [...assignments].sort(
      (a, b) =>
        getBoardPositionHierarchyRank(a.cargo) - getBoardPositionHierarchyRank(b.cargo) ||
        a.ordem - b.ordem,
    );
    for (const assignment of ordenados) {
      const member = await container.repositories.member.findById(assignment.memberId);
      if (!member || member.tenantId !== authContext.tenantId || member.deletedAt) continue;
      if (assinantes.some((item) => item.memberId === member.id)) continue;
      const ehCargoVeneravel = assignment.cargo === 'veneravel_mestre';
      assinantes.push({
        memberId: member.id,
        nome: member.nomeCompleto,
        cargo: assignment.cargo,
        cargoLabel: getBoardPositionLabel(assignment.cargo),
        ehVeneravel: ehCargoVeneravel,
      });
      if (ehCargoVeneravel) {
        veneravelNome = member.nomeCompleto;
        ehVeneravel = member.situacao === 'ativo' && member.userId === authContext.uid;
      }
    }
  }

  return {
    podePublicar: ehVeneravel || hasPermission(authContext, 'news:manage'),
    veneravelNome,
    gestaoNome,
    assinantes,
  };
}

/**
 * Só decide se o menu mostra "Publicar a Palavra" (auditoria de
 * 18/12/2026, B11): mesma regra de `resolvePalavraDoVeneravelAccess`
 * (Venerável Mestre ativo da Gestão vigente ou `news:manage`), mas lê no
 * máximo um cadastro, o do Venerável, em vez da diretoria inteira.
 */
export async function podePublicarPalavraDoVeneravel(authContext: AuthContext): Promise<boolean> {
  if (hasPermission(authContext, 'news:manage')) return true;
  try {
    const container = createServerContainer();
    const term = await container.repositories.boardTerm.findActive(authContext.tenantId);
    if (!term) return false;
    const assignments = await container.repositories.boardPositionAssignment.listByGestao(term.id);
    const veneravel = assignments.find((item) => item.cargo === 'veneravel_mestre');
    if (!veneravel) return false;
    const member = await container.repositories.member.findById(veneravel.memberId);
    return Boolean(
      member &&
        member.tenantId === authContext.tenantId &&
        !member.deletedAt &&
        member.situacao === 'ativo' &&
        member.userId === authContext.uid,
    );
  } catch {
    return false;
  }
}

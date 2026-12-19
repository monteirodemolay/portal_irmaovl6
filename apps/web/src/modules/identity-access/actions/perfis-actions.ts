'use server';

import { revalidatePath } from 'next/cache';
import { hasPermission } from '@vl6/domain';
import { createServerContainer, syncUserClaims } from '@vl6/infra';
import { isPerfilGestaoKey, type PerfilGestaoKey } from '@vl6/shared';
import { canSeeAdministracao } from '@/lib/auth/is-admin-tier';
import { papelEfetivo, perfisDoUsuario } from '@/lib/auth/perfis-efetivos';
import { requireSession } from '@/lib/auth/require-session';

export interface PerfisState {
  error: string | null;
  success?: string;
}

/**
 * Grava os perfis da Gestão dados à mão a um Irmão (19/12/2026) e
 * atualiza as permissões do login dele, já somadas aos perfis do cargo.
 * Só a Administração da Loja dá perfis. A conta é auditada.
 */
export async function salvarPerfisAction(
  userId: string,
  _prev: PerfisState,
  formData: FormData,
): Promise<PerfisState> {
  const session = await requireSession();
  if (!canSeeAdministracao(session.role) || !hasPermission(session.authContext, 'user:manage')) {
    return { error: 'Só a Administração dá perfis.' };
  }
  const perfis = formData
    .getAll('perfil')
    .map(String)
    .filter((p): p is PerfilGestaoKey => isPerfilGestaoKey(p));
  const container = createServerContainer();
  const user = await container.repositories.user.findById(userId);
  if (!user || user.tenantId !== session.authContext.tenantId) {
    return { error: 'Conta não encontrada.' };
  }
  const atualizado = {
    ...user,
    perfisGestao: [...new Set(perfis)],
    updatedAt: new Date(),
    updatedBy: session.authContext.uid,
  };
  await container.repositories.user.update(atualizado);
  const role = await container.repositories.role.findById(user.roleId);
  if (role) {
    const efetivo = papelEfetivo(role, await perfisDoUsuario(atualizado));
    if (efetivo) await syncUserClaims(atualizado, efetivo);
  }
  revalidatePath('/admin/pessoas/perfis');
  return { error: null, success: 'Perfis salvos.' };
}

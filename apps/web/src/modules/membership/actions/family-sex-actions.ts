'use server';

import { revalidatePath } from 'next/cache';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';

export interface SexoFilhosState {
  error: string | null;
  success?: string;
  /** Marca do último salvamento, para a lista recomeçar com os valores gravados. */
  salvoEm?: number;
}

/**
 * Grava o sexo dos filhos marcados na tela "Filhos: filho ou filha"
 * (19/12/2026). Campos `sexo__<memberId>__<filhoId>`; só regrava o
 * cadastro do Irmão que mudou. O repositório de Irmãos é auditado, então
 * cada mudança fica na Auditoria com o antes e o depois.
 */
export async function salvarSexoDosFilhosAction(
  _prev: SexoFilhosState,
  formData: FormData,
): Promise<SexoFilhosState> {
  const session = await requireSession();
  if (!hasPermission(session.authContext, 'member:update')) {
    return { error: 'Você não tem permissão para alterar cadastros.' };
  }
  const porIrmao = new Map<string, Map<string, 'M' | 'F' | null>>();
  for (const [chave, valor] of formData.entries()) {
    if (!chave.startsWith('sexo__')) continue;
    const [, memberId, filhoId] = chave.split('__');
    if (!memberId || !filhoId) continue;
    const sexo = valor === 'M' || valor === 'F' ? valor : null;
    if (!porIrmao.has(memberId)) porIrmao.set(memberId, new Map());
    porIrmao.get(memberId)!.set(filhoId, sexo);
  }
  const container = createServerContainer();
  let alterados = 0;
  for (const [memberId, filhos] of porIrmao) {
    const member = await container.repositories.member.findById(memberId);
    if (!member || member.tenantId !== session.authContext.tenantId || member.deletedAt) continue;
    let mudou = false;
    const novos = (member.filhos ?? []).map((filho) => {
      if (!filhos.has(filho.id)) return filho;
      const sexo = filhos.get(filho.id) ?? null;
      if ((filho.sexo ?? null) === sexo) return filho;
      mudou = true;
      return { ...filho, sexo };
    });
    if (!mudou) continue;
    await container.repositories.member.update({
      ...member,
      filhos: novos,
      updatedAt: new Date(),
      updatedBy: session.authContext.uid,
    });
    alterados += 1;
  }
  revalidatePath('/admin/pessoas/familia');
  revalidatePath('/admin/novo/teste-irmao/fatos-da-semana');
  return {
    error: null,
    salvoEm: Date.now(),
    success:
      alterados === 0
        ? 'Nada mudou.'
        : `Salvo em ${alterados} ${alterados === 1 ? 'cadastro' : 'cadastros'}.`,
  };
}

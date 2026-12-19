import 'server-only';
import { unstable_cache } from 'next/cache';
import type { Role, User } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import {
  PERFIL_DO_CARGO,
  isPerfilGestaoKey,
  somarPermissoes,
  type BoardPositionKey,
  type PerfilGestaoKey,
} from '@vl6/shared';

/** Tag para limpar o cache quando a nominata da Gestão vigente muda. */
export const TAG_GESTAO_VIGENTE = 'gestao-vigente';

/**
 * Cargos de cada Irmão na Gestão vigente, guardados por 10 minutos para
 * não reler a nominata a cada página (a cota diária do Firestore pesa).
 * As telas da Gestão limpam o cache pela tag quando a nominata muda.
 */
const cargosVigentes = unstable_cache(
  async (tenantId: string): Promise<Record<string, BoardPositionKey[]>> => {
    const container = createServerContainer();
    const term = await container.repositories.boardTerm.findActive(tenantId);
    if (!term) return {};
    const assignments = await container.repositories.boardPositionAssignment.listByGestao(term.id);
    const mapa: Record<string, BoardPositionKey[]> = {};
    for (const a of assignments) {
      (mapa[a.memberId] ??= []).push(a.cargo as BoardPositionKey);
    }
    return mapa;
  },
  ['cargos-vigentes-v1'],
  { revalidate: 600, tags: [TAG_GESTAO_VIGENTE] },
);

/** Perfis do Irmão: os dados pela Administração somados aos do cargo vigente. */
export async function perfisDoUsuario(user: User): Promise<PerfilGestaoKey[]> {
  const perfis = new Set<PerfilGestaoKey>(
    (user.perfisGestao ?? []).filter((p): p is PerfilGestaoKey => isPerfilGestaoKey(p)),
  );
  if (user.memberId) {
    try {
      const cargos = (await cargosVigentes(user.tenantId))[user.memberId] ?? [];
      for (const cargo of cargos) {
        const perfil = PERFIL_DO_CARGO[cargo];
        if (perfil) perfis.add(perfil);
      }
    } catch {
      // Sem a nominata, fica só com os perfis dados à mão.
    }
  }
  return [...perfis];
}

/**
 * Papel efetivo: o papel do Irmão com as permissões dos perfis somadas.
 * Administração da Loja já tem tudo e volta como está. Com perfil somado,
 * o papel vira "personalizado" (`sistemico: false`) para que as regras de
 * acesso olhem as permissões, não a chave de fábrica.
 */
export function papelEfetivo(role: Role | null, perfis: PerfilGestaoKey[]): Role | null {
  if (!role || perfis.length === 0) return role;
  if (role.sistemico && (role.chave === 'admin' || role.chave === 'super_admin')) return role;
  return {
    ...role,
    sistemico: false,
    permissoes: somarPermissoes(role.permissoes, perfis),
  };
}

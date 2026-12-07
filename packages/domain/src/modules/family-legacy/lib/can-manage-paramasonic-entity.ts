import { hasPermission, type AuthContext } from '../../../shared/auth-context';
import type { ParamasonicEntity } from '../entities/paramasonic-entity.entity';

/**
 * Quem pode alimentar a entidade (fotos, agenda): a Administração, com
 * `paramasonicEntity:manage`, ou um gestor designado naquela entidade
 * (`managerUserIds`). Gestor de uma entidade não vê nem edita outra.
 */
export function canManageParamasonicEntity(ctx: AuthContext, entity: ParamasonicEntity): boolean {
  return hasPermission(ctx, 'paramasonicEntity:manage') || entity.managerUserIds.includes(ctx.uid);
}

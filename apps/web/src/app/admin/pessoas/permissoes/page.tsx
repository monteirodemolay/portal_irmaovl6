import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { Badge } from '@vl6/ui';
import { rotuloDaPermissao, rotuloDoPapel } from '@/lib/auth/rotulos-permissao';
import { requirePagePermission } from '@/lib/auth/require-permission';
import { SyncRolePermissionsButton } from '@/modules/identity-access/components/sync-role-permissions-button';
import { EnsureParamasonicRoleButton } from '@/modules/identity-access/components/ensure-paramasonic-role-button';
import { EnsureBibliotecarioRoleButton } from '@/modules/identity-access/components/ensure-bibliotecario-role-button';

export default async function PermissionsPage() {
  const session = await requirePagePermission('role:read');

  const container = createServerContainer();
  const roles = await container.useCases.listRoles.execute(session.authContext);
  const canManage = hasPermission(session.authContext, 'role:manage');

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="vl6-titulo-tela">Permissões</h1>
          <p className="text-muted">O que cada papel pode ver e gerir no Portal.</p>
        </div>
        {canManage && (
          <div className="flex flex-wrap gap-2">
            <EnsureBibliotecarioRoleButton />
            <EnsureParamasonicRoleButton />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-4">
        {roles.map((role) => (
          <div key={role.id} className="border-border bg-surface rounded-lg border p-4 shadow-sm">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="font-display font-semibold">{rotuloDoPapel(role.nome)}</h2>
                {role.sistemico && <Badge variant="outline">papel do sistema</Badge>}
              </div>
              {role.sistemico && canManage && <SyncRolePermissionsButton roleId={role.id} />}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {role.permissoes.length === 0 ? (
                <span className="text-muted text-sm">Sem permissões.</span>
              ) : (
                role.permissoes.map((perm) => (
                  <Badge key={perm} variant="default" title={perm}>
                    {rotuloDaPermissao(perm)}
                  </Badge>
                ))
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

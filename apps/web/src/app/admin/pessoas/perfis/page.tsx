import { notFound } from 'next/navigation';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { PERFIL_GESTAO_KEYS, PERFIS_GESTAO, type PerfilGestaoKey } from '@vl6/shared';
import { canSeeAdministracao } from '@/lib/auth/is-admin-tier';
import { perfisDoUsuario } from '@/lib/auth/perfis-efetivos';
import { requireSession } from '@/lib/auth/require-session';
import { roleDisplayLabel } from '@/lib/auth/role-display-label';
import { todosOsIrmaos } from '@/modules/membership/lib/todos-os-irmaos';
import { AjudaBotao } from '@/modules/admin/components/ajuda-botao';
import { FormularioPerfis } from './formulario';

export const metadata = { title: 'Perfis da Gestão · Gestão VL6' };

export default async function PerfisPage() {
  const session = await requireSession();
  if (!canSeeAdministracao(session.role) || !hasPermission(session.authContext, 'user:manage')) {
    notFound();
  }
  const tenantId = session.authContext.tenantId;
  const container = createServerContainer();
  const [users, roles, irmaos] = await Promise.all([
    container.repositories.user.listByTenant(tenantId),
    container.repositories.role.listByTenant(tenantId),
    todosOsIrmaos(tenantId),
  ]);
  const nomes = new Map(irmaos.map((m) => [m.id, m.nomeCompleto]));
  const papeis = new Map(roles.map((r) => [r.id, r]));
  const linhas = await Promise.all(
    users
      .filter((u) => !u.deletedAt && u.statusConta === 'active')
      .map(async (u) => {
        const todos = await perfisDoUsuario(u);
        const manuais = new Set(u.perfisGestao ?? []);
        return {
          id: u.id,
          nome: (u.memberId && nomes.get(u.memberId)) || u.email,
          papel: roleDisplayLabel(papeis.get(u.roleId) ?? null),
          manuais: [...manuais] as PerfilGestaoKey[],
          doCargo: todos.filter((p) => !manuais.has(p)),
        };
      }),
  );
  linhas.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-accent text-xs font-semibold uppercase tracking-[0.18em]">Acessos</p>
          <h1 className="font-display mt-1 text-3xl font-semibold">Perfis da Gestão</h1>
          <p className="text-muted mt-2 max-w-2xl text-sm leading-6">
            Cada perfil abre os módulos de uma função. Os acessos se somam. Venerável, Secretário e
            Tesoureiro vêm sozinhos pelo cargo na Gestão vigente.
          </p>
        </div>
        <AjudaBotao titulo="Como dar um perfil">
          Marque os perfis do Irmão e toque em Salvar. Ele vê os novos módulos no próximo acesso.
          Perfil do cargo aparece marcado e travado: para tirar, mude a nominata da Gestão.
        </AjudaBotao>
      </header>
      <ul className="m-0 grid list-none gap-2 p-0 text-sm">
        {PERFIL_GESTAO_KEYS.map((chave) => (
          <li key={chave}>
            <strong>{PERFIS_GESTAO[chave].nome}:</strong> {PERFIS_GESTAO[chave].descricao}
          </li>
        ))}
      </ul>
      <ul className="m-0 grid list-none gap-3 p-0">
        {linhas.map((linha) => (
          <li key={linha.id}>
            <FormularioPerfis linha={linha} />
          </li>
        ))}
      </ul>
    </div>
  );
}

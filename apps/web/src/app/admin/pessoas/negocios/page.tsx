import { createServerContainer } from '@vl6/infra';
import { EmptyState } from '@vl6/ui';
import { requirePagePermission } from '@/lib/auth/require-permission';
import { ApagarNegociosAntigosForm } from '@/modules/central/components/apagar-negocios-antigos-form';
import { todosOsIrmaos } from '@/modules/membership/lib/todos-os-irmaos';

export const dynamic = 'force-dynamic';

/**
 * Negócios antigos da Central (decisão de Luís, 20/12/2026): empresas e
 * atividades ficam só no VL6 Business. Esta tela lista o que ainda está
 * guardado nos perfis da Central e permite apagar tudo de uma vez.
 */
export default async function NegociosAntigosPage() {
  const session = await requirePagePermission('memberCentral:manage');
  const container = createServerContainer();
  const tenantId = session.authContext.tenantId;
  const [perfis, irmaos] = await Promise.all([
    container.repositories.memberCentralProfile.listByTenant(tenantId),
    todosOsIrmaos(tenantId).catch(() => []),
  ]);
  const nomes = new Map(irmaos.map((m) => [m.id, m.nomeCompleto]));
  const linhas = perfis
    .filter((p) => p.negocios.length > 0)
    .flatMap((p) =>
      p.negocios.map((n) => ({
        id: `${p.memberId}-${n.id}`,
        irmao: nomes.get(p.memberId) ?? p.memberId,
        empresa: n.nomeEmpresa || 'Sem nome',
        situacao: n.status,
      })),
    )
    .sort((a, b) => a.irmao.localeCompare(b.irmao, 'pt-BR'));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="vl6-titulo-tela">Negócios antigos</h1>
        <p className="text-muted mt-1 max-w-2xl text-sm">
          Empresas e atividades dos Irmãos agora ficam só no VL6 Business. Aqui estão os negócios
          antigos que ainda estavam guardados nos perfis e que não aparecem mais em nenhuma tela.
        </p>
      </div>

      {linhas.length === 0 ? (
        <EmptyState title="Nenhum negócio antigo guardado" />
      ) : (
        <>
          <div className="border-border bg-surface overflow-x-auto rounded-lg border shadow-sm">
            <table className="vl6-tabela w-full text-sm">
              <thead className="border-border border-b text-left">
                <tr>
                  <th className="px-4 py-3 font-medium">Irmão</th>
                  <th className="px-4 py-3 font-medium">Empresa</th>
                  <th className="px-4 py-3 font-medium">Situação</th>
                </tr>
              </thead>
              <tbody>
                {linhas.map((linha) => (
                  <tr key={linha.id} className="border-border border-b last:border-0">
                    <td data-rotulo="Irmão" className="px-4 py-3">
                      {linha.irmao}
                    </td>
                    <td data-rotulo="Empresa" className="px-4 py-3">
                      {linha.empresa}
                    </td>
                    <td data-rotulo="Situação" className="px-4 py-3">
                      {linha.situacao}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ApagarNegociosAntigosForm total={linhas.length} />
        </>
      )}
    </div>
  );
}

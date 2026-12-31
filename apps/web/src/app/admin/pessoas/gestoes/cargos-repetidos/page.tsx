import { getBoardPositionLabel } from '@vl6/shared';
import { createServerContainer } from '@vl6/infra';
import { EmptyState } from '@vl6/ui';
import { requirePagePermission } from '@/lib/auth/require-permission';
import { UnirCargosRepetidosForm } from '@/modules/governance/components/unir-cargos-repetidos-form';
import { todosOsIrmaos } from '@/modules/membership/lib/todos-os-irmaos';

export const dynamic = 'force-dynamic';

const DATA = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'UTC',
});

/**
 * Cargos repetidos no histórico (pedido de Luís, 20/12/2026): o mesmo
 * Irmão no mesmo cargo e na mesma Gestão gravado em mais de um registro.
 * A tela lista os grupos e une cada um num registro só, com o período da
 * própria Gestão.
 */
export default async function CargosRepetidosPage() {
  const session = await requirePagePermission('boardTerm:manage');
  const container = createServerContainer();
  const tenantId = session.authContext.tenantId;
  const [historico, gestoes, irmaos] = await Promise.all([
    container.repositories.memberPositionHistory.listByTenant(tenantId),
    container.repositories.boardTerm.listByTenant(tenantId),
    todosOsIrmaos(tenantId).catch(() => []),
  ]);
  const nomes = new Map(irmaos.map((m) => [m.id, m.nomeCompleto]));
  const gestaoNome = new Map(gestoes.map((g) => [g.id, g.nome]));

  const grupos = new Map<string, typeof historico>();
  for (const entrada of historico) {
    const chave = `${entrada.memberId}|${entrada.cargo}|${entrada.gestaoId}`;
    grupos.set(chave, [...(grupos.get(chave) ?? []), entrada]);
  }
  const repetidos = [...grupos.values()]
    .filter((lista) => lista.length > 1)
    .map((lista) => {
      const primeiro = lista[0]!;
      return {
        chave: `${primeiro.memberId}-${primeiro.cargo}-${primeiro.gestaoId}`,
        irmao: nomes.get(primeiro.memberId) ?? primeiro.memberId,
        cargo: getBoardPositionLabel(primeiro.cargo),
        gestao: gestaoNome.get(primeiro.gestaoId) ?? 'Gestão não encontrada',
        registros: [...lista]
          .sort((a, b) => a.dataInicio.getTime() - b.dataInicio.getTime())
          .map((e) =>
            e.dataFim
              ? `${DATA.format(e.dataInicio)} a ${DATA.format(e.dataFim)}`
              : `desde ${DATA.format(e.dataInicio)}`,
          ),
      };
    })
    .sort((a, b) => a.irmao.localeCompare(b.irmao, 'pt-BR'));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="vl6-titulo-tela">Cargos repetidos</h1>
        <p className="text-muted mt-1 max-w-2xl text-sm">
          O mesmo Irmão no mesmo cargo e na mesma Gestão, gravado em mais de um registro. Ao unir,
          cada cargo fica num registro só, com o período da própria Gestão.
        </p>
      </div>
      {repetidos.length === 0 ? (
        <EmptyState title="Nenhum cargo repetido" />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-[#e4dcc6] bg-white">
            <table className="vl6-tabela w-full text-left text-sm">
              <thead className="text-[#5b6472]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Irmão</th>
                  <th className="px-4 py-3 font-semibold">Cargo</th>
                  <th className="px-4 py-3 font-semibold">Gestão</th>
                  <th className="px-4 py-3 font-semibold">Registros</th>
                </tr>
              </thead>
              <tbody>
                {repetidos.map((grupo) => (
                  <tr key={grupo.chave} className="border-t border-[#f0e8d4] align-top">
                    <td data-rotulo="Irmão" className="px-4 py-3">
                      {grupo.irmao}
                    </td>
                    <td data-rotulo="Cargo" className="px-4 py-3">
                      {grupo.cargo}
                    </td>
                    <td data-rotulo="Gestão" className="px-4 py-3">
                      {grupo.gestao}
                    </td>
                    <td data-rotulo="Registros" className="px-4 py-3">
                      {grupo.registros.map((r, i) => (
                        <span key={i} className="block">
                          {r}
                        </span>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <UnirCargosRepetidosForm total={repetidos.length} />
        </>
      )}
    </div>
  );
}

import type { AuthContext } from '@vl6/domain';
import type { ServerContainer } from '@vl6/infra';
import { rotuloDoOutroNoLaco } from '../lib/rotulo-do-laco';
import { LegadoSecretariaBotao } from './legado-secretaria-botao';

const SITUACAO: Record<string, string> = {
  confirmed: 'Confirmado pelos dois',
  pending: 'Informado, aguardando o outro Irmão',
  declined: 'Excluído pelo outro Irmão',
  not_required: '',
};

/**
 * Legado da família visto pela Secretaria (item 13 do desenho aprovado em
 * 21/12/2026): todos os laços do Irmão, inclusive os excluídos pelo outro
 * Irmão, com "Excluir" para corrigir ou liberar um novo cadastro.
 */
export async function LegadoSecretariaCard({
  container,
  ctx,
  memberId,
}: {
  container: ServerContainer;
  ctx: AuthContext;
  memberId: string;
}) {
  const lacos = (
    await container.repositories.familyRelationship
      .listByEndpoint(ctx.tenantId, 'member', memberId)
      .catch(() => [])
  ).filter((r) => !r.deletedAt);
  if (lacos.length === 0) return null;

  const linhas = await Promise.all(
    lacos.map(async (r) => {
      const outroEhFrom = r.toKind === 'member' && r.toId === memberId;
      const kind = outroEhFrom ? r.fromKind : r.toKind;
      const id = outroEhFrom ? r.fromId : r.toId;
      const nome =
        kind === 'member'
          ? ((await container.repositories.member.findById(id).catch(() => null))?.nomeCompleto ??
            'Irmão')
          : ((await container.repositories.familyPerson.findById(id).catch(() => null))
              ?.nomeCompleto ?? 'Familiar');
      return {
        id: r.id,
        nome,
        rotulo: rotuloDoOutroNoLaco(r, memberId),
        situacao: SITUACAO[r.confirmationStatus] ?? '',
      };
    }),
  );

  return (
    <section className="min-w-0 rounded-3xl border border-[#e7dfca] bg-white/90 p-5">
      <p className="m-0 text-xs font-extrabold tracking-[0.12em] text-[#8a6a1f]">
        LEGADO DA FAMÍLIA · SECRETARIA
      </p>
      <ul className="m-0 mt-3 grid list-none gap-0 p-0">
        {linhas.map((l) => (
          <li
            key={l.id}
            className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eee6d3] py-2 text-[15px] text-[#24344d]"
          >
            <span className="min-w-0 [overflow-wrap:anywhere]">
              <strong>{l.nome}</strong> <span className="text-[#687386]">· {l.rotulo}</span>
              {l.situacao ? (
                <span className="block text-xs text-[#687386]">{l.situacao}</span>
              ) : null}
            </span>
            <LegadoSecretariaBotao lacoId={l.id} nome={l.nome} />
          </li>
        ))}
      </ul>
      <p className="m-0 mt-2 text-[13px] text-[#687386]">
        Excluir aqui libera um novo cadastro do mesmo laço. Fica registrado na Auditoria.
      </p>
    </section>
  );
}

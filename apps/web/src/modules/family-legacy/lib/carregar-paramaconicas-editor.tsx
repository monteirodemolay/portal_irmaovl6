import 'server-only';
import type { AuthContext } from '@vl6/domain';
import type { ServerContainer } from '@vl6/infra';
import { FRATERNAL_AFFILIATION_LABELS, type FamilyPersonRefKind } from '@vl6/shared';
import { ParamaconicasEditor } from '../components/paramaconicas-editor';
import { paramaconicasDaLoja } from './vinculos-paramaconicos';

export async function carregarParamaconicasEditor(
  container: ServerContainer,
  ctx: AuthContext,
  personKind: FamilyPersonRefKind,
  personId: string,
) {
  const [loja, registros] = await Promise.all([
    paramaconicasDaLoja(ctx.tenantId).catch(() => ({ entidades: [], integrantes: [] })),
    container.repositories.personFraternalRecord
      .listByPerson(ctx.tenantId, personKind, personId)
      .catch(() => []),
  ]);
  return (
    <ParamaconicasEditor
      dados={{
        personKind,
        personId,
        entidades: loja.entidades.map((e) => ({
          id: e.id,
          nome:
            e.unitNumber && !e.name.includes(e.unitNumber)
              ? `${e.name}, nº ${e.unitNumber}`
              : e.name,
        })),
        registros: registros
          .filter((r) => !r.deletedAt)
          .map((r) => ({
            id: r.id,
            titulo:
              [r.unidadeNome ?? r.organizacaoNome, r.unidadeNumero ? `nº ${r.unidadeNumero}` : null]
                .filter(Boolean)
                .join(', ') || FRATERNAL_AFFILIATION_LABELS[r.affiliationKind],
            cargos: r.cargos.join(', '),
            privado: !['members', 'archive'].includes(r.visibility),
          })),
      }}
    />
  );
}

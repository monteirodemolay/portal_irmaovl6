import 'server-only';
import { unstable_cache } from 'next/cache';
import Link from '@/components/link';
import { entidadeDoRegistro, type AuthContext, type PersonFraternalRecord } from '@vl6/domain';
import { createServerContainer, type ServerContainer } from '@vl6/infra';
import {
  FRATERNAL_AFFILIATION_LABELS,
  PARAMASONIC_ENTITY_MEMBER_CATEGORY_LABELS,
  type FamilyPersonRefKind,
  type FraternalAffiliationKind,
} from '@vl6/shared';

/**
 * Vínculos com paramaçônicas de um Irmão ou familiar (30/12/2026, pedido de
 * Luís: "entrar no link para verificar qual Capítulo participava e quais
 * cargos tem cadastrado"). Junta, só para mostrar, as duas fontes que já
 * existem: a lista de integrantes de cada entidade e a trajetória registrada
 * na pessoa. Nada é copiado.
 */
export interface VinculoParamaconico {
  chave: string;
  ordem: string;
  unidade: string | null;
  href: string | null;
  cargos: string[];
  detalhes: string[];
  atual: boolean;
}

interface EntidadeEmCache {
  id: string;
  kind: Exclude<FraternalAffiliationKind, 'mason'>;
  name: string;
  shortName: string;
  unitNumber: string | null;
}
interface IntegranteEmCache {
  entityId: string;
  memberId: string | null;
  conjugeDeMemberId: string | null;
  cargo: string | null;
  categoria: string | null;
  ativo: boolean;
  desde: number | null;
}

/** Entidades e integrantes, guardados por uma hora (cota do Firestore). */
export const paramaconicasDaLoja = unstable_cache(
  async (
    tenantId: string,
  ): Promise<{ entidades: EntidadeEmCache[]; integrantes: IntegranteEmCache[] }> => {
    const c = createServerContainer();
    const entidades = (await c.repositories.paramasonicEntity.listByTenant(tenantId)).filter(
      (e) => !e.deletedAt,
    );
    const integrantes = (
      await Promise.all(
        entidades.map((e) => c.repositories.paramasonicEntityMember.listByEntity(tenantId, e.id)),
      )
    )
      .flat()
      .filter((m) => !m.deletedAt && (m.memberId || m.conjugeDeMemberId));
    return {
      entidades: entidades.map((e) => ({
        id: e.id,
        kind: e.kind,
        name: e.name,
        shortName: e.shortName,
        unitNumber: e.unitNumber,
      })),
      integrantes: integrantes.map((m) => ({
        entityId: m.entityId,
        memberId: m.memberId,
        conjugeDeMemberId: m.conjugeDeMemberId,
        cargo: m.cargo,
        categoria: m.categoria ? PARAMASONIC_ENTITY_MEMBER_CATEGORY_LABELS[m.categoria] : null,
        ativo: m.situacao === 'ativo',
        desde: m.dataIngresso ? new Date(m.dataIngresso).getUTCFullYear() : null,
      })),
    };
  },
  ['paramaconicas-da-loja-v2'],
  { revalidate: 3600, tags: ['paramaconicas-da-loja'] },
);

const VISIVEL = new Set(['members', 'archive']);

const nomeComNumero = (nome: string, numero: string | null) =>
  numero && !nome.includes(numero) ? `${nome}, nº ${numero}` : nome;

function doRegistro(r: PersonFraternalRecord, entidades: EntidadeEmCache[]): VinculoParamaconico {
  const entidade = entidadeDoRegistro(r, entidades);
  const nome = entidade?.name ?? r.unidadeNome ?? r.organizacaoNome;
  const local = [r.cidade, r.estado].filter(Boolean).join(', ');
  const inicio = r.dataIniciacao ? new Date(r.dataIniciacao).getUTCFullYear() : null;
  return {
    chave: `r:${r.id}`,
    ordem: FRATERNAL_AFFILIATION_LABELS[r.affiliationKind],
    unidade: nome
      ? nomeComNumero(nome, entidade?.unitNumber ?? r.unidadeNumero)
      : r.unidadeNumero
        ? `nº ${r.unidadeNumero}`
        : null,
    href: entidade ? `/paramaconicas/${entidade.id}` : null,
    cargos: [...r.cargos, ...r.titulos],
    detalhes: [r.grau, r.potencia, local || null, inicio ? `desde ${inicio}` : null].filter(
      (d): d is string => !!d,
    ),
    atual: false,
  };
}

export async function vinculosParamaconicos(
  container: ServerContainer,
  ctx: AuthContext,
  pessoa: {
    kind: FamilyPersonRefKind;
    id: string;
    /** Irmão de quem a pessoa é cônjuge: vale a lista da Fraternidade Feminina. */
    conjugeDeMemberId?: string | null;
  },
  verReservados: boolean,
): Promise<VinculoParamaconico[]> {
  const [{ entidades, integrantes }, registros] = await Promise.all([
    paramaconicasDaLoja(ctx.tenantId).catch(() => ({ entidades: [], integrantes: [] })),
    container.repositories.personFraternalRecord
      .listByPerson(ctx.tenantId, pessoa.kind, pessoa.id)
      .catch(() => []),
  ]);
  const entidadePorId = new Map(entidades.map((e) => [e.id, e]));
  const daLista: VinculoParamaconico[] = [];
  for (const m of integrantes) {
    const daPessoa =
      pessoa.kind === 'member'
        ? m.memberId === pessoa.id
        : !!pessoa.conjugeDeMemberId && m.conjugeDeMemberId === pessoa.conjugeDeMemberId;
    const e = entidadePorId.get(m.entityId);
    if (!daPessoa || !e) continue;
    // Vários cargos na mesma entidade ficam num cartão só.
    const existente = daLista.find((v) => v.chave === `e:${e.id}`);
    if (existente) {
      if (m.cargo && !existente.cargos.includes(m.cargo)) existente.cargos.push(m.cargo);
      if (m.categoria && !existente.detalhes.includes(m.categoria))
        existente.detalhes.push(m.categoria);
      existente.atual ||= m.ativo;
      continue;
    }
    daLista.push({
      chave: `e:${e.id}`,
      ordem: FRATERNAL_AFFILIATION_LABELS[e.kind],
      unidade: nomeComNumero(e.name, e.unitNumber),
      href: `/paramaconicas/${e.id}`,
      cargos: m.cargo ? [m.cargo] : [],
      detalhes: [m.categoria, m.desde ? `desde ${m.desde}` : null].filter((d): d is string => !!d),
      atual: m.ativo,
    });
  }
  // O registro da pessoa entra no cartão da mesma entidade, se já houver um.
  for (const r of registros) {
    if (r.deletedAt || (!verReservados && !VISIVEL.has(r.visibility))) continue;
    const v = doRegistro(r, entidades);
    const mesmo =
      (v.href && daLista.find((d) => d.href === v.href)) ||
      (!v.unidade && daLista.find((d) => d.ordem === v.ordem));
    if (mesmo) {
      for (const c of v.cargos) if (!mesmo.cargos.includes(c)) mesmo.cargos.push(c);
      for (const d of v.detalhes) if (!mesmo.detalhes.includes(d)) mesmo.detalhes.push(d);
    } else {
      daLista.push(v);
    }
  }
  return daLista;
}

export function CartoesParamaconicas({ vinculos }: { vinculos: VinculoParamaconico[] }) {
  return (
    <ul className="m-0 grid list-none gap-2.5 p-0">
      {vinculos.map((v) => {
        const conteudo = (
          <>
            <span className="min-w-0 flex-1">
              <span className="block text-xs text-[#5b6472]">{v.ordem}</span>
              <strong className="block text-[15px] leading-tight text-[#0b1f3a] [overflow-wrap:anywhere]">
                {v.unidade ?? 'Unidade não informada'}
              </strong>
              {v.cargos.length > 0 ? (
                <span className="mt-1.5 flex flex-wrap gap-1.5">
                  {v.cargos.map((c) => (
                    <span
                      key={c}
                      className="rounded-full bg-[#efe4c4] px-2.5 py-0.5 text-xs font-extrabold text-[#0b1f3a]"
                    >
                      {c}
                    </span>
                  ))}
                </span>
              ) : (
                <span className="mt-0.5 block text-[13px] text-[#5b6472]">
                  Nenhum cargo registrado
                </span>
              )}
              {v.detalhes.length > 0 || v.atual ? (
                <span className="mt-1 block text-[13px] text-[#5b6472]">
                  {[...v.detalhes, v.atual ? 'integrante atual' : null].filter(Boolean).join(' · ')}
                </span>
              ) : null}
            </span>
            {v.href ? (
              <span
                aria-hidden="true"
                className="shrink-0 self-center text-2xl leading-none text-[#c9a54a]"
              >
                ›
              </span>
            ) : null}
          </>
        );
        const classe =
          'flex min-h-11 min-w-0 gap-3 rounded-2xl border border-[#e4dcc6] bg-white p-3.5 no-underline';
        return (
          <li key={v.chave}>
            {v.href ? (
              <Link
                href={v.href}
                className={`${classe} hover:border-[#c9a54a]`}
                title={`Abrir ${v.unidade ?? v.ordem}: integrantes e cargos`}
              >
                {conteudo}
              </Link>
            ) : (
              <div className={classe}>{conteudo}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

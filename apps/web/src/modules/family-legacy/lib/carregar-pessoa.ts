import 'server-only';
import {
  deriveKinships,
  hasPermission,
  masculinizeKinshipLabel,
  type AuthContext,
  type FamilyPerson,
  type Member,
  type RelationshipEdge,
} from '@vl6/domain';
import type { ServerContainer } from '@vl6/infra';
import { genderizeKinshipLabel } from '@vl6/shared';
import { hrefDaPessoa } from '@/lib/membership/portal-paths';

const VISIVEL = new Set(['members', 'archive']);

export interface ParenteDaPessoa {
  key: string;
  kind: 'member' | 'familyPerson';
  nome: string;
  fotoUrl: string | null;
  parentesco: string;
  href: string;
  direto: boolean;
  falecido: boolean;
}

export interface PaginaDaPessoa {
  pessoa: FamilyPerson;
  podeEditar: boolean;
  /** Visível aos Irmãos em geral, ou só a quem cadastrou e à Gestão. */
  publica: boolean;
  parentes: ParenteDaPessoa[];
  /** Irmão de quem a pessoa é cônjuge, se houver. */
  conjugeDe: { id: string; nome: string } | null;
  /** Cadastro de Irmão confirmado como a mesma pessoa. */
  perfilNoPortal: { nome: string; href: string } | null;
  /** Mesma pessoa cadastrada por outras famílias. */
  tambemEm: { nome: string; href: string; familiaDe: string }[];
  cadastradoPor: string | null;
}

/**
 * Página de um familiar ou pessoa sem cadastro de Irmão. Mostra só o que o
 * perfil de quem a cadastrou já mostraria: pessoa e laços visíveis aos
 * Irmãos, família não escondida e nunca menor de idade. Quem cadastrou e a
 * Gestão veem tudo e editam.
 */
export async function carregarPessoa(
  container: ServerContainer,
  ctx: AuthContext,
  personId: string,
  meuId: string | null,
): Promise<PaginaDaPessoa | null> {
  const pessoa = await container.repositories.familyPerson.findById(personId);
  if (!pessoa || pessoa.tenantId !== ctx.tenantId || pessoa.deletedAt) return null;
  const podeEditar =
    hasPermission(ctx, 'member:update') || (!!meuId && pessoa.managedByMemberId === meuId);
  if (!podeEditar && !hasPermission(ctx, 'memberDirectory:read')) return null;

  const membros = new Map<string, Member | null>();
  const membro = async (id: string) => {
    if (!membros.has(id)) {
      const m = await container.repositories.member.findById(id).catch(() => null);
      membros.set(id, m && m.tenantId === ctx.tenantId && !m.deletedAt ? m : null);
    }
    return membros.get(id) ?? null;
  };
  const gestor = await membro(pessoa.managedByMemberId);
  const pessoaVisivel = (p: FamilyPerson) => VISIVEL.has(p.visibility) && !p.menorDeIdade;

  const lacos = (await container.repositories.familyRelationship.listByTenant(ctx.tenantId)).filter(
    (r) => !r.deletedAt && r.confirmationStatus !== 'declined' && r.relationKind !== 'sponsor_of',
  );
  const lacosVisiveis = lacos.filter((r) => VISIVEL.has(r.visibility));
  const minhas = (lista: typeof lacos) =>
    lista.filter(
      (r) =>
        (r.fromKind === 'familyPerson' && r.fromId === personId) ||
        (r.toKind === 'familyPerson' && r.toId === personId),
    );
  const publica =
    pessoaVisivel(pessoa) &&
    gestor?.familiaVisivelIrmaos !== false &&
    minhas(lacosVisiveis).length > 0;
  if (!podeEditar && !publica) return null;

  const usados = podeEditar ? lacos : lacosVisiveis;
  const arestas: RelationshipEdge[] = usados.map((r) => ({
    id: r.id,
    from: { kind: r.fromKind, id: r.fromId },
    to: { kind: r.toKind, id: r.toId },
    relationKind: r.relationKind,
    parentRole: r.parentRole,
    childRole: r.childRole,
  }));
  const derivados = deriveKinships({ kind: 'familyPerson', id: personId }, arestas);
  // Laços declarados (padrasto, responsável, "outro") não passam pela cadeia.
  const jaDerivados = new Set(derivados.map((d) => `${d.person.kind}:${d.person.id}`));
  const declarados = minhas(usados)
    .filter((r) => ['declared_kinship', 'guardian_of', 'step_parent_of'].includes(r.relationKind))
    .map((r) => {
      const souFrom = r.fromKind === 'familyPerson' && r.fromId === personId;
      return {
        person: souFrom ? { kind: r.toKind, id: r.toId } : { kind: r.fromKind, id: r.fromId },
        label:
          r.relationKind === 'declared_kinship'
            ? `Parentesco: ${r.declaredLabel ?? 'declarado'}`
            : r.relationKind === 'guardian_of'
              ? souFrom
                ? 'Sob sua responsabilidade'
                : 'Responsável'
              : souFrom
                ? 'Enteado(a)'
                : 'Padrasto ou madrasta',
        direct: true,
      };
    })
    .filter((d) => !jaDerivados.has(`${d.person.kind}:${d.person.id}`));

  const todos = [...derivados, ...declarados];
  const idsPessoas = [
    ...new Set(todos.filter((d) => d.person.kind === 'familyPerson').map((d) => d.person.id)),
  ];
  const pessoasPorId = new Map(
    (await container.repositories.familyPerson.listByIds(ctx.tenantId, idsPessoas)).map((p) => [
      p.id,
      p,
    ]),
  );
  const parentes: ParenteDaPessoa[] = [];
  for (const d of todos) {
    if (d.person.kind === 'member') {
      const m = await membro(d.person.id);
      if (!m || (!podeEditar && m.familiaVisivelIrmaos === false)) continue;
      parentes.push({
        key: `member:${m.id}`,
        kind: 'member',
        nome: m.nomeCompleto,
        fotoUrl: m.fotoUrl ?? null,
        parentesco: masculinizeKinshipLabel(d.label),
        href: hrefDaPessoa('member', m.id),
        direto: d.direct,
        falecido: m.situacao === 'falecido',
      });
    } else {
      const p = pessoasPorId.get(d.person.id);
      if (!p || p.deletedAt || (!podeEditar && !pessoaVisivel(p))) continue;
      // Quem cadastrou não ganha acesso aos familiares privados de outro Irmão.
      if (
        !pessoaVisivel(p) &&
        !hasPermission(ctx, 'member:update') &&
        p.managedByMemberId !== meuId
      )
        continue;
      parentes.push({
        key: `familyPerson:${p.id}`,
        kind: 'familyPerson',
        nome: p.nomeCompleto,
        fotoUrl: p.fotoUrl,
        parentesco: genderizeKinshipLabel(d.label, p.sexo ?? null),
        href: hrefDaPessoa('familyPerson', p.id),
        direto: d.direct,
        falecido: p.lifeStatus === 'deceased',
      });
    }
  }
  parentes.sort((a, b) => Number(b.direto) - Number(a.direto));

  const casamento = minhas(usados).find(
    (r) =>
      ['spouse_of', 'partner_of'].includes(r.relationKind) &&
      (r.fromKind === 'member' || r.toKind === 'member'),
  );
  const conjuge = casamento
    ? await membro(casamento.fromKind === 'member' ? casamento.fromId : casamento.toId)
    : null;

  const ligado = pessoa.linkedMemberId ? await membro(pessoa.linkedMemberId) : null;
  const outras = await Promise.all(
    (pessoa.mesmaPessoaIds ?? []).map((id) => container.repositories.familyPerson.findById(id)),
  );
  const tambemEm: PaginaDaPessoa['tambemEm'] = [];
  for (const o of outras) {
    if (!o || o.deletedAt || o.tenantId !== ctx.tenantId) continue;
    const dono = await membro(o.managedByMemberId);
    if (
      !hasPermission(ctx, 'member:update') &&
      (!pessoaVisivel(o) || dono?.familiaVisivelIrmaos === false)
    )
      continue;
    tambemEm.push({
      nome: o.nomeCompleto,
      href: hrefDaPessoa('familyPerson', o.id),
      familiaDe: dono?.nomeCompleto ?? 'outro Irmão',
    });
  }

  return {
    pessoa,
    podeEditar,
    publica,
    parentes,
    conjugeDe: conjuge ? { id: conjuge.id, nome: conjuge.nomeCompleto } : null,
    perfilNoPortal: ligado
      ? { nome: ligado.nomeCompleto, href: hrefDaPessoa('member', ligado.id) }
      : null,
    tambemEm,
    cadastradoPor: gestor?.nomeCompleto ?? null,
  };
}

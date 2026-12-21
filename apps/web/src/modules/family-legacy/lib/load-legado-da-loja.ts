import 'server-only';
import { deriveKinships, type AuthContext, type RelationshipEdge } from '@vl6/domain';
import { normalizeNameForSearch } from '@vl6/shared';
import type { ServerContainer } from '@vl6/infra';

const VISIVEL = new Set(['members', 'archive']);

export interface LegadoPessoaDTO {
  kind: 'member' | 'familyPerson';
  id: string;
  nome: string;
  macom: boolean;
  falecido: boolean;
  geracao: number;
}

export interface LegadoFamiliaDTO {
  titulo: string;
  pessoas: LegadoPessoaDTO[];
  irmaos: number;
  geracoesDeMacons: number;
  /** Irmão usado como referência das gerações, para o link "Ver a árvore". */
  referenciaMemberId: string;
}

export interface LegadoPadrinhoDTO {
  padrinho: { id: string; nome: string };
  afilhados: { id: string; nome: string }[];
}

export interface LegadoDaLojaDTO {
  familias: LegadoFamiliaDTO[];
  padrinhos: LegadoPadrinhoDTO[];
  encontrados: { kind: 'member' | 'familyPerson'; id: string; nome: string; parenteDe: string[] }[];
}

function sobrenomeMaisComum(nomes: string[]): string {
  const contagem = new Map<string, number>();
  for (const nome of nomes) {
    const partes = nome.trim().split(/\s+/);
    const ultimo = partes.at(-1);
    if (ultimo && partes.length > 1) contagem.set(ultimo, (contagem.get(ultimo) ?? 0) + 1);
  }
  return [...contagem.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
}

/**
 * Página "Legado da Loja" (prévia aprovada por Luís em 21/12/2026): as
 * famílias com mais de um Irmão, as gerações de maçons, padrinhos e
 * afilhados, e a busca de parentes por nome. Só entram laços visíveis aos
 * Irmãos, não recusados, de Irmãos que mostram a família, e familiares
 * maiores de idade marcados como visíveis.
 */
export async function loadLegadoDaLojaDTO(
  container: ServerContainer,
  ctx: AuthContext,
  termo: string,
): Promise<LegadoDaLojaDTO> {
  const todas = await container.repositories.familyRelationship.listByTenant(ctx.tenantId);
  const ativas = todas.filter((r) => !r.deletedAt && r.confirmationStatus !== 'declined');

  const memberIds = new Set<string>();
  const pessoaIds = new Set<string>();
  for (const r of ativas) {
    for (const [kind, id] of [
      [r.fromKind, r.fromId],
      [r.toKind, r.toId],
    ] as const) {
      (kind === 'member' ? memberIds : pessoaIds).add(id);
    }
  }
  const [membros, pessoas] = await Promise.all([
    Promise.all([...memberIds].map((id) => container.repositories.member.findById(id).catch(() => null))),
    pessoaIds.size > 0
      ? container.repositories.familyPerson.listByIds(ctx.tenantId, [...pessoaIds])
      : Promise.resolve([]),
  ]);
  const membroPorId = new Map(
    membros
      .filter((m) => m !== null && m.tenantId === ctx.tenantId && !m.deletedAt)
      .map((m) => [m!.id, m!]),
  );
  const pessoaPorId = new Map(
    pessoas
      .filter((p) => !p.deletedAt && VISIVEL.has(p.visibility) && !p.menorDeIdade)
      .map((p) => [p.id, p]),
  );
  const visivel = (kind: string, id: string) =>
    kind === 'member'
      ? membroPorId.has(id) && membroPorId.get(id)!.familiaVisivelIrmaos !== false
      : pessoaPorId.has(id);

  const parentesco = ativas.filter(
    (r) => r.relationKind !== 'sponsor_of' && VISIVEL.has(r.visibility) && visivel(r.fromKind, r.fromId) && visivel(r.toKind, r.toId),
  );
  const padrinhoLacos = ativas.filter(
    (r) => r.relationKind === 'sponsor_of' && membroPorId.has(r.fromId) && membroPorId.has(r.toId),
  );

  // Maçons de fora do Portal: registro de Maçonaria visível.
  const macomDeFora = new Set<string>();
  await Promise.all(
    [...pessoaPorId.keys()].map(async (id) => {
      const registros = await container.repositories.personFraternalRecord
        .listByPerson(ctx.tenantId, 'familyPerson', id)
        .catch(() => []);
      if (registros.some((r) => !r.deletedAt && r.affiliationKind === 'mason' && VISIVEL.has(r.visibility))) {
        macomDeFora.add(id);
      }
    }),
  );

  // Componentes ligados (famílias) por busca em largura.
  const vizinhos = new Map<string, string[]>();
  const chave = (kind: string, id: string) => `${kind}:${id}`;
  for (const r of parentesco) {
    const a = chave(r.fromKind, r.fromId);
    const b = chave(r.toKind, r.toId);
    vizinhos.set(a, [...(vizinhos.get(a) ?? []), b]);
    vizinhos.set(b, [...(vizinhos.get(b) ?? []), a]);
  }
  const visto = new Set<string>();
  const componentes: string[][] = [];
  for (const inicio of vizinhos.keys()) {
    if (visto.has(inicio)) continue;
    const fila = [inicio];
    const comp: string[] = [];
    visto.add(inicio);
    while (fila.length > 0) {
      const atual = fila.shift()!;
      comp.push(atual);
      for (const v of vizinhos.get(atual) ?? []) {
        if (!visto.has(v)) {
          visto.add(v);
          fila.push(v);
        }
      }
    }
    componentes.push(comp);
  }

  const edges: RelationshipEdge[] = parentesco.map((r) => ({
    id: r.id,
    from: { kind: r.fromKind, id: r.fromId },
    to: { kind: r.toKind, id: r.toId },
    relationKind: r.relationKind,
    parentRole: r.parentRole,
    childRole: r.childRole,
  }));

  const familias: LegadoFamiliaDTO[] = [];
  for (const comp of componentes) {
    const irmaosDoComp = comp.filter((k) => k.startsWith('member:'));
    if (irmaosDoComp.length < 2) continue;
    const referencia = irmaosDoComp[0]!.slice('member:'.length);
    const derivados = deriveKinships({ kind: 'member', id: referencia }, edges, 8);
    const geracaoDe = new Map(derivados.map((d) => [chave(d.person.kind, d.person.id), d.generation]));
    geracaoDe.set(`member:${referencia}`, 0);
    const lista: LegadoPessoaDTO[] = comp
      .map((k) => {
        const [kind, id] = k.split(':') as ['member' | 'familyPerson', string];
        const membro = kind === 'member' ? membroPorId.get(id) : null;
        const pessoa = kind === 'familyPerson' ? pessoaPorId.get(id) : null;
        return {
          kind,
          id,
          nome: membro?.nomeCompleto ?? pessoa?.nomeCompleto ?? '',
          macom: kind === 'member' || macomDeFora.has(id),
          falecido: membro ? membro.situacao === 'falecido' : pessoa?.lifeStatus === 'deceased',
          geracao: geracaoDe.get(k) ?? 0,
        };
      })
      .filter((p) => p.nome)
      .sort((a, b) => a.geracao - b.geracao || a.nome.localeCompare(b.nome));
    const sobrenome = sobrenomeMaisComum(lista.map((p) => p.nome));
    familias.push({
      titulo: sobrenome ? `Família ${sobrenome}` : 'Família da Loja',
      pessoas: lista,
      irmaos: irmaosDoComp.length,
      geracoesDeMacons: new Set(lista.filter((p) => p.macom).map((p) => p.geracao)).size,
      referenciaMemberId: referencia,
    });
  }
  familias.sort((a, b) => b.geracoesDeMacons - a.geracoesDeMacons || b.irmaos - a.irmaos);

  const porPadrinho = new Map<string, LegadoPadrinhoDTO>();
  for (const r of padrinhoLacos) {
    const padrinho = membroPorId.get(r.fromId)!;
    const afilhado = membroPorId.get(r.toId)!;
    const atual = porPadrinho.get(padrinho.id) ?? {
      padrinho: { id: padrinho.id, nome: padrinho.nomeCompleto },
      afilhados: [],
    };
    atual.afilhados.push({ id: afilhado.id, nome: afilhado.nomeCompleto });
    porPadrinho.set(padrinho.id, atual);
  }

  const encontrados: LegadoDaLojaDTO['encontrados'] = [];
  const busca = normalizeNameForSearch(termo);
  if (busca.length >= 3) {
    for (const comp of componentes) {
      const irmaosNomes = comp
        .filter((k) => k.startsWith('member:'))
        .map((k) => membroPorId.get(k.slice(7))?.nomeCompleto)
        .filter((n): n is string => !!n);
      for (const k of comp) {
        const [kind, id] = k.split(':') as ['member' | 'familyPerson', string];
        const nome = kind === 'member' ? membroPorId.get(id)?.nomeCompleto : pessoaPorId.get(id)?.nomeCompleto;
        if (!nome || !normalizeNameForSearch(nome).includes(busca)) continue;
        encontrados.push({ kind, id, nome, parenteDe: irmaosNomes.filter((n) => n !== nome) });
      }
    }
  }

  return { familias, padrinhos: [...porPadrinho.values()], encontrados };
}

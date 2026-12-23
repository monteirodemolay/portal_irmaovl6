import 'server-only';
import { cache } from 'react';
import { getGestaoCeremonies, hasPermission, type AuthContext } from '@vl6/domain';
import type { ServerContainer } from '@vl6/infra';
import {
  genderizeKinshipLabel,
  getBoardPositionHierarchyRank,
  getBoardPositionLabel,
} from '@vl6/shared';
import { MEMBER_DEGREE_LABELS } from '@/lib/membership/member-degree-label';
import { rotuloDoOutroNoLaco } from '@/modules/family-legacy/lib/rotulo-do-laco';
import {
  chaveNo,
  maiuscula,
  type ArestaConstelacao,
  type GrafoConstelacao,
  type NoConstelacao,
} from './grafo-constelacao';

const VISIVEL = new Set(['members', 'archive']);

const CERIMONIA: Record<string, { evento: string; irmao: string }> = {
  iniciacao: { evento: 'Iniciação', irmao: 'Iniciado' },
  elevacao: { evento: 'Elevação', irmao: 'Elevado' },
  exaltacao: { evento: 'Exaltação', irmao: 'Exaltado' },
};

// Grafo da Constelação (fase 3, 21/12/2026). Só entra o que a sessão já
// pode ver em outras telas: Irmãos pelo caso de uso da Comunidade (que só
// entrega o bloco autorizado), laços do Legado visíveis aos Irmãos, não
// recusados, de Irmãos que mostram a família, sem menores de idade;
// padrinhos entre Irmãos; gestões, cargos e cerimônias com boardTerm:read.
// Memoizado por requisição para não reler o banco na mesma página.
export const loadGrafoConstelacao = cache(
  async (container: ServerContainer, ctx: AuthContext): Promise<GrafoConstelacao> => {
    const nos = new Map<string, NoConstelacao>();
    const arestas: ArestaConstelacao[] = [];
    if (!hasPermission(ctx, 'memberDirectory:read')) return { nos, arestas };

    const diretorio = await container.useCases.searchDirectory.execute(ctx, {});
    const irmaos = diretorio.ok ? diretorio.value.items : [];
    for (const i of irmaos) {
      nos.set(chaveNo('member', i.memberId), {
        key: chaveNo('member', i.memberId),
        tipo: 'member',
        id: i.memberId,
        nome: i.nomeCompleto,
        detalhe:
          i.situacao === 'falecido'
            ? 'In Memoriam'
            : (i.cargoAtual ?? MEMBER_DEGREE_LABELS[i.grau] ?? null),
        fotoUrl: i.fotoUrl ?? null,
      });
    }
    const irmaoVisivel = (id: string) => nos.has(chaveNo('member', id));

    await Promise.all([
      adicionarFamilia(container, ctx, nos, arestas, irmaoVisivel),
      hasPermission(ctx, 'boardTerm:read')
        ? adicionarGestoes(container, ctx, nos, arestas, irmaoVisivel)
        : Promise.resolve(),
    ]);
    return { nos, arestas };
  },
);

async function adicionarFamilia(
  container: ServerContainer,
  ctx: AuthContext,
  nos: Map<string, NoConstelacao>,
  arestas: ArestaConstelacao[],
  irmaoVisivel: (id: string) => boolean,
): Promise<void> {
  const todas = await container.repositories.familyRelationship
    .listByTenant(ctx.tenantId)
    .catch(() => []);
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
    Promise.all(
      [...memberIds].map((id) => container.repositories.member.findById(id).catch(() => null)),
    ),
    pessoaIds.size > 0
      ? container.repositories.familyPerson.listByIds(ctx.tenantId, [...pessoaIds]).catch(() => [])
      : Promise.resolve([]),
  ]);
  const mostraFamilia = new Set(
    membros
      .filter(
        (m) =>
          m !== null &&
          m.tenantId === ctx.tenantId &&
          !m.deletedAt &&
          m.familiaVisivelIrmaos !== false &&
          irmaoVisivel(m.id),
      )
      .map((m) => m!.id),
  );
  const pessoaPorId = new Map(
    pessoas
      .filter((p) => !p.deletedAt && VISIVEL.has(p.visibility) && !p.menorDeIdade)
      .map((p) => [p.id, p]),
  );
  const pontaVisivel = (kind: string, id: string) =>
    kind === 'member' ? irmaoVisivel(id) : pessoaPorId.has(id);

  for (const r of ativas) {
    if (!pontaVisivel(r.fromKind, r.fromId) || !pontaVisivel(r.toKind, r.toId)) continue;
    const ehPadrinho = r.relationKind === 'sponsor_of';
    if (ehPadrinho) {
      if (r.fromKind !== 'member' || r.toKind !== 'member') continue;
    } else {
      if (!VISIVEL.has(r.visibility)) continue;
      // Um Irmão que escondeu a família não aparece em laço de família.
      if (r.fromKind === 'member' && !mostraFamilia.has(r.fromId)) continue;
      if (r.toKind === 'member' && !mostraFamilia.has(r.toId)) continue;
    }
    for (const [kind, id] of [
      [r.fromKind, r.fromId],
      [r.toKind, r.toId],
    ] as const) {
      if (kind !== 'familyPerson') continue;
      const p = pessoaPorId.get(id)!;
      const key = chaveNo('familyPerson', id);
      if (!nos.has(key)) {
        nos.set(key, {
          key,
          tipo: 'familyPerson',
          id,
          nome: p.nomeCompleto,
          detalhe:
            p.lifeStatus === 'deceased' || p.dataFalecimento ? 'Falecido(a)' : 'Fora do Portal',
          fotoUrl: p.fotoUrl ?? null,
        });
      }
    }
    const rotulo = (meuId: string, outroKind: string, outroId: string) => {
      const base = rotuloDoOutroNoLaco(r, meuId);
      const sexo = outroKind === 'familyPerson' ? (pessoaPorId.get(outroId)?.sexo ?? null) : null;
      return maiuscula(sexo ? genderizeKinshipLabel(base, sexo) : base);
    };
    arestas.push({
      de: chaveNo(r.fromKind as 'member' | 'familyPerson', r.fromId),
      para: chaveNo(r.toKind as 'member' | 'familyPerson', r.toId),
      tipo: ehPadrinho ? 'padrinhos' : 'familia',
      rotuloParaDe: rotulo(r.fromId, r.toKind, r.toId),
      rotuloDeDePara: rotulo(r.toId, r.fromKind, r.fromId),
    });
  }
}

async function adicionarGestoes(
  container: ServerContainer,
  ctx: AuthContext,
  nos: Map<string, NoConstelacao>,
  arestas: ArestaConstelacao[],
  irmaoVisivel: (id: string) => boolean,
): Promise<void> {
  const gestoes = await container.repositories.boardTerm.listByTenant(ctx.tenantId).catch(() => []);
  await Promise.all(
    gestoes.map(async (g) => {
      const [atribuicoes, cerimonias] = await Promise.all([
        container.repositories.boardPositionAssignment.listByGestao(g.id).catch(() => []),
        getGestaoCeremonies(
          {
            archiveItemRepository: container.repositories.archiveItem,
            eventRepository: container.repositories.event,
            memberRepository: container.repositories.member,
          },
          g.id,
        ).catch(() => []),
      ]);
      const gKey = chaveNo('gestao', g.id);
      const comIrmao = atribuicoes
        .filter((a) => irmaoVisivel(a.memberId))
        .sort(
          (a, b) => getBoardPositionHierarchyRank(a.cargo) - getBoardPositionHierarchyRank(b.cargo),
        );
      if (comIrmao.length > 0) {
        const vm = comIrmao.find((a) => a.cargo === 'veneravel_mestre');
        nos.set(gKey, {
          key: gKey,
          tipo: 'gestao',
          id: g.id,
          nome: g.nome,
          detalhe: vm ? `Venerável: ${nos.get(chaveNo('member', vm.memberId))?.nome ?? ''}` : null,
          fotoUrl: null,
        });
        for (const a of comIrmao) {
          const cargo = getBoardPositionLabel(a.cargo);
          arestas.push({
            de: chaveNo('member', a.memberId),
            para: gKey,
            tipo: 'gestoes',
            rotuloParaDe: cargo,
            rotuloDeDePara: cargo,
          });
        }
      }
      for (const c of cerimonias) {
        const membros = c.membros.filter((m) => irmaoVisivel(m.memberId));
        if (membros.length === 0) continue;
        const eKey = chaveNo('evento', c.eventId);
        const nome = CERIMONIA[c.tipo] ?? { evento: 'Cerimônia', irmao: 'Participou' };
        if (!nos.has(eKey)) {
          nos.set(eKey, {
            key: eKey,
            tipo: 'evento',
            id: c.eventId,
            nome: c.eventTitulo,
            // Só o ano: o tipo (Iniciação, Elevação) vai na ligação de cada
            // Irmão, porque o mesmo evento pode ter mais de uma cerimônia.
            detalhe: String(new Date(c.data).getUTCFullYear()),
            fotoUrl: null,
          });
        }
        for (const m of membros) {
          arestas.push({
            de: chaveNo('member', m.memberId),
            para: eKey,
            tipo: 'cerimonias',
            rotuloParaDe: nome.evento,
            rotuloDeDePara: nome.irmao,
          });
        }
      }
    }),
  );
}

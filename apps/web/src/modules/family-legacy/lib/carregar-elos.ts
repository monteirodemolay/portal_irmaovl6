import 'server-only';
import { nascimentosIncompativeis, nomesParecidos, type AuthContext } from '@vl6/domain';
import type { ServerContainer } from '@vl6/infra';
import { normalizeNameForSearch, type FamilyPersonRefKind } from '@vl6/shared';
import { hrefDaPessoa } from '@/lib/membership/portal-paths';

/** Um cadastro que pode ser, ou já foi confirmado como, a mesma pessoa. */
export interface EloDTO {
  /** Familiar em que a decisão fica guardada. */
  personId: string;
  outroKind: FamilyPersonRefKind;
  outroId: string;
  nome: string;
  fotoUrl: string | null;
  detalhe: string;
  href: string;
  situacao: 'ligado' | 'sugerido' | 'descartado';
}

const ano = (d: Date | null | undefined) => (d ? new Date(d).getUTCFullYear() : null);

/**
 * Elos de ligação (30/12/2026). Nome igual só gera sugestão: quem decide é
 * quem cadastrou ou a Secretaria, vendo a foto, o ano e a família de cada um.
 * Datas de nascimento diferentes já descartam sozinhas.
 */
export async function carregarElos(
  container: ServerContainer,
  ctx: AuthContext,
  alvo: { kind: FamilyPersonRefKind; id: string; nome: string; nascimento: Date | null },
): Promise<EloDTO[]> {
  const primeiroNome = normalizeNameForSearch(alvo.nome).split(' ')[0] ?? '';
  if (primeiroNome.length < 2) return [];
  const [pessoas, irmaos] = await Promise.all([
    container.repositories.familyPerson.searchByNormalizedName(ctx.tenantId, primeiroNome, 200),
    alvo.kind === 'familyPerson'
      ? container.repositories.member
          .search({ tenantId: ctx.tenantId, nome: primeiroNome }, { limit: 100 })
          .then((p) => p.items)
          .catch(() => [])
      : [],
  ]);
  const gestores = new Map<string, string>();
  const eu =
    alvo.kind === 'familyPerson'
      ? (pessoas.find((p) => p.id === alvo.id) ??
        (await container.repositories.familyPerson.findById(alvo.id)))
      : null;

  const elos: EloDTO[] = [];
  for (const p of pessoas) {
    if (p.id === alvo.id) continue;
    const ligado =
      alvo.kind === 'member' ? p.linkedMemberId === alvo.id : !!eu?.mesmaPessoaIds?.includes(p.id);
    const descartado =
      alvo.kind === 'member'
        ? !!p.homonimosDescartados?.includes(`member:${alvo.id}`)
        : !!eu?.homonimosDescartados?.includes(`familyPerson:${p.id}`);
    const parecido =
      nomesParecidos(alvo.nome, p.nomeCompleto) &&
      !nascimentosIncompativeis(alvo.nascimento, p.dataNascimento) &&
      !(alvo.kind === 'member' && p.linkedMemberId);
    if (!ligado && !descartado && !parecido) continue;
    if (!gestores.has(p.managedByMemberId)) {
      const g = await container.repositories.member.findById(p.managedByMemberId).catch(() => null);
      gestores.set(p.managedByMemberId, g?.nomeCompleto ?? 'outro Irmão');
    }
    elos.push({
      personId: alvo.kind === 'member' ? p.id : alvo.id,
      outroKind: alvo.kind === 'member' ? 'member' : 'familyPerson',
      outroId: alvo.kind === 'member' ? alvo.id : p.id,
      nome: p.nomeCompleto,
      fotoUrl: p.fotoUrl,
      detalhe: [
        ano(p.dataNascimento) ? `nascimento em ${ano(p.dataNascimento)}` : null,
        p.cidade,
        `no Legado de ${gestores.get(p.managedByMemberId)}`,
      ]
        .filter(Boolean)
        .join(' · '),
      href: hrefDaPessoa('familyPerson', p.id),
      situacao: ligado ? 'ligado' : descartado ? 'descartado' : 'sugerido',
    });
  }
  for (const m of irmaos) {
    const ligado = eu?.linkedMemberId === m.id;
    const descartado = !!eu?.homonimosDescartados?.includes(`member:${m.id}`);
    const parecido =
      !eu?.linkedMemberId &&
      nomesParecidos(alvo.nome, m.nomeCompleto) &&
      !nascimentosIncompativeis(alvo.nascimento, m.dataNascimento);
    if (m.deletedAt || (!ligado && !descartado && !parecido)) continue;
    elos.push({
      personId: alvo.id,
      outroKind: 'member',
      outroId: m.id,
      nome: `Ir∴ ${m.nomeCompleto}`,
      fotoUrl: m.fotoUrl ?? null,
      detalhe: ['Irmão da Loja', m.situacao === 'falecido' ? 'In Memoriam' : null]
        .filter(Boolean)
        .join(' · '),
      href: hrefDaPessoa('member', m.id),
      situacao: ligado ? 'ligado' : descartado ? 'descartado' : 'sugerido',
    });
  }
  return elos;
}

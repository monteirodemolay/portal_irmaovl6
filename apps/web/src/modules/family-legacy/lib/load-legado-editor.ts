import 'server-only';
import type { AuthContext, FamilyRelationship } from '@vl6/domain';
import type { ServerContainer } from '@vl6/infra';
import { FAMILY_DISPLAY_GROUPS } from '@vl6/shared';
import { loadOwnerFamilyNetworkDTO } from './load-owner-family-network-dto';
import { hrefDaPessoa } from '@/lib/membership/portal-paths';
import { rotuloDoOutroNoLaco } from './rotulo-do-laco';

export interface LegadoLinhaDTO {
  key: string;
  nome: string;
  /** Perfil do Irmão ou página do familiar. */
  href: string;
  rotulo: string;
  ehIrmao: boolean;
  /** `confirmado` | `informado` (aguarda o outro Irmão) | `null` (não precisa). */
  situacao: 'confirmado' | 'informado' | null;
  /** Laço que esta linha exclui; `null` quando a linha é só calculada (ex.: avô vindo do perfil do pai). */
  lacoId: string | null;
}

export interface LegadoRecebidoDTO {
  lacoId: string;
  quemCadastrou: string;
  /** Como você aparece para quem cadastrou ("irmão", "pai", "afilhado maçônico"). */
  comoVoceAparece: string;
}

export interface LegadoEditorDTO {
  linhas: LegadoLinhaDTO[];
  recebidos: LegadoRecebidoDTO[];
  /** Laços que outro Irmão excluiu e que só a Secretaria refaz. */
  excluidosPeloOutro: { nome: string; rotulo: string }[];
  ancoras: { value: string; label: string }[];
}

const vazio: LegadoEditorDTO = { linhas: [], recebidos: [], excluidosPeloOutro: [], ancoras: [] };

function primeiroNome(nome: string): string {
  return nome.trim().split(/\s+/)[0] ?? nome;
}

/**
 * Dados da seção "Legado da família" do Editar perfil: as pessoas da rede do
 * Irmão (com o parentesco calculado), os laços que outros Irmãos informaram
 * sobre ele e as opções de "De quem?".
 */
export async function loadLegadoEditorDTO(
  container: ServerContainer,
  ctx: AuthContext,
  memberId: string,
): Promise<LegadoEditorDTO> {
  const [rede, diretos, gerenciadas] = await Promise.all([
    loadOwnerFamilyNetworkDTO(container, ctx, memberId).catch(() => null),
    container.repositories.familyRelationship.listByEndpoint(ctx.tenantId, 'member', memberId),
    container.repositories.familyPerson.listManagedByMember(ctx.tenantId, memberId),
  ]);
  if (!rede) return { ...vazio, ancoras: [{ value: `member|${memberId}`, label: 'Meu' }] };

  const ativos = diretos.filter((r) => !r.deletedAt);
  const gerenciadaIds = new Set(gerenciadas.map((p) => p.id));
  const lacosCriadosPorMim = (
    await Promise.all(
      [...gerenciadaIds].map((id) =>
        container.repositories.familyRelationship.listByEndpoint(ctx.tenantId, 'familyPerson', id),
      ),
    )
  )
    .flat()
    .filter((r) => !r.deletedAt && r.confirmationStatus !== 'declined');

  const outrosMembroIds = new Set<string>();
  for (const r of ativos) {
    if (r.fromKind === 'member' && r.fromId !== memberId) outrosMembroIds.add(r.fromId);
    if (r.toKind === 'member' && r.toId !== memberId) outrosMembroIds.add(r.toId);
  }
  const criadores = new Set(ativos.map((r) => r.createdBy).filter(Boolean));
  const [membros, criadoresResolvidos] = await Promise.all([
    Promise.all([...outrosMembroIds].map((id) => container.repositories.member.findById(id))),
    Promise.all(
      [...criadores].map(
        async (uid) =>
          [uid, await container.repositories.member.findByUserId(ctx.tenantId, uid)] as const,
      ),
    ),
  ]);
  const membroPorId = new Map(membros.filter((m) => m !== null).map((m) => [m!.id, m!]));
  const membroPorUid = new Map(
    criadoresResolvidos.filter(([, m]) => m !== null).map(([uid, m]) => [uid, m!]),
  );

  const lacoDaPessoa = (
    kind: 'member' | 'familyPerson',
    id: string,
  ): FamilyRelationship | undefined =>
    lacosCriadosPorMim.find(
      (r) => (r.fromKind === kind && r.fromId === id) || (r.toKind === kind && r.toId === id),
    );

  const linhas: LegadoLinhaDTO[] = [];
  for (const grupo of FAMILY_DISPLAY_GROUPS) {
    for (const pessoa of rede.groups[grupo]) {
      const direto = pessoa.relationshipId
        ? ativos.find((r) => r.id === pessoa.relationshipId)
        : undefined;
      const lacoId = pessoa.relationshipId ?? lacoDaPessoa(pessoa.kind, pessoa.id)?.id ?? null;
      const situacao =
        direto?.confirmationStatus === 'confirmed'
          ? 'confirmado'
          : direto?.confirmationStatus === 'pending'
            ? 'informado'
            : null;
      linhas.push({
        key: pessoa.key,
        nome: pessoa.nomeCompleto,
        href: hrefDaPessoa(pessoa.kind, pessoa.id),
        rotulo: pessoa.parentesco,
        ehIrmao: pessoa.kind === 'member',
        situacao,
        lacoId,
      });
    }
  }

  // Filiação maçônica (padrinho e afilhados) não passa pela cadeia de parentesco.
  for (const r of ativos) {
    if (r.relationKind !== 'sponsor_of' || r.confirmationStatus === 'declined') continue;
    const outroId = r.fromId === memberId ? r.toId : r.fromId;
    const outro = membroPorId.get(outroId);
    if (!outro) continue;
    linhas.push({
      key: `sponsor:${r.id}`,
      nome: outro.nomeCompleto,
      href: hrefDaPessoa('member', outro.id),
      rotulo: rotuloDoOutroNoLaco(r, memberId),
      ehIrmao: true,
      situacao: r.confirmationStatus === 'confirmed' ? 'confirmado' : 'informado',
      lacoId: r.id,
    });
  }

  const recebidos: LegadoRecebidoDTO[] = [];
  const excluidosPeloOutro: LegadoEditorDTO['excluidosPeloOutro'] = [];
  for (const r of ativos) {
    if (r.fromKind !== 'member' || r.toKind !== 'member') continue;
    const criador = membroPorUid.get(r.createdBy);
    const fuiEuQueCadastrei = r.createdBy === ctx.uid;
    const outraPonta =
      criador && (criador.id === r.fromId || criador.id === r.toId)
        ? criador
        : membroPorId.get(r.fromId === memberId ? r.toId : r.fromId);
    if (r.confirmationStatus === 'pending' && !fuiEuQueCadastrei && outraPonta) {
      recebidos.push({
        lacoId: r.id,
        // Laço lançado pela Secretaria: quem conta é a outra ponta, não quem digitou.
        quemCadastrou: outraPonta.nomeCompleto,
        comoVoceAparece: rotuloDoOutroNoLaco(r, outraPonta.id),
      });
    }
    if (r.confirmationStatus === 'declined' && fuiEuQueCadastrei) {
      const outroId = r.fromId === memberId ? r.toId : r.fromId;
      const outro = membroPorId.get(outroId);
      if (outro) {
        excluidosPeloOutro.push({
          nome: outro.nomeCompleto,
          rotulo: rotuloDoOutroNoLaco(r, memberId),
        });
      }
    }
  }

  const ancoras = [
    { value: `member|${memberId}`, label: 'Meu' },
    ...FAMILY_DISPLAY_GROUPS.flatMap((g) => rede.groups[g])
      .filter((p) => (p.kind === 'member' ? p.direct : gerenciadaIds.has(p.id)))
      .map((p) => ({
        value: `${p.kind}|${p.id}`,
        label: `De ${p.kind === 'member' ? 'Ir∴ ' : ''}${primeiroNome(p.nomeCompleto)} (${p.parentesco.toLowerCase()})`,
      })),
  ];

  return { linhas, recebidos, excluidosPeloOutro, ancoras };
}

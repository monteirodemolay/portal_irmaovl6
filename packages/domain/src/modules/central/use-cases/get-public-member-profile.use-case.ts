import { origemMaconica } from '../../membership/lib/loja-de-origem';
import { TERMINAL_MEMBER_SITUATION_STATUSES } from '@vl6/shared';
import type { AuthContext } from '../../../shared/auth-context';
import { hasPermission, requirePermission } from '../../../shared/auth-context';
import { ok, type Result } from '../../../shared/result';
import {
  buildPublicMemberProfileDTO,
  type PublicMemberProfileDTO,
} from '../dtos/public-member-profile.dto';
import { resolveEffectivePublication } from '../lib/resolve-effective-publication';
import type { IMemberCentralProfileRepository } from '../repositories/member-central-profile.repository';
import type { IPublicationSettingsRepository } from '../repositories/publication-settings.repository';
import type { IMemberRepository } from '../../membership/repositories/member.repository';
import type { IMemberPositionHistoryRepository } from '../../membership/repositories/member-position-history.repository';
import type { IMemberSituationRecordRepository } from '../../membership/repositories/member-situation-record.repository';
import type { IBoardTermRepository } from '../../governance/repositories/board-term.repository';
import type { ICommitteeRepository } from '../../governance/repositories/committee.repository';
import {
  getMemberJourneyCargos,
  getMemberJourneyCommittees,
} from '../../governance/lib/get-member-journey';
import type { IArchiveMediaRepository } from '../../archive/repositories/archive-media.repository';
import type { IMediaAssetRepository } from '../../archive/repositories/media-asset.repository';
import type { IArchiveItemRepository } from '../../archive/repositories/archive-item.repository';
import type { IEventRepository } from '../../agenda/repositories/event.repository';
import { getCeremonyMates, getMemberCeremonyEventIds } from '../../archive/lib/get-ceremony-mates';
import type { IFamilyRelationshipRepository } from '../../family-legacy/repositories/family-relationship.repository';
import type { IFamilyPersonRepository } from '../../family-legacy/repositories/family-person.repository';
import type { IPersonFraternalRecordRepository } from '../../family-legacy/repositories/person-fraternal-record.repository';
import type { ITenantRepository } from '../../tenancy/repositories/tenant.repository';
import {
  buildFiliacaoMaconica,
  buildPublicFamiliaLegado,
} from '../lib/build-public-familia-legado';
import { resolveImmediateFamilyAffiliations } from '../lib/resolve-immediate-family-affiliations';

import type { IPhilosophicalJourneyRepository } from '../../honors/repositories/philosophical-journey.repository';

export interface GetPublicMemberProfileDeps {
  memberRepository: IMemberRepository;
  tenantRepository: ITenantRepository;
  memberCentralProfileRepository: IMemberCentralProfileRepository;
  publicationSettingsRepository: IPublicationSettingsRepository;
  memberPositionHistoryRepository: IMemberPositionHistoryRepository;
  memberSituationRecordRepository: IMemberSituationRecordRepository;
  boardTermRepository: IBoardTermRepository;
  committeeRepository: ICommitteeRepository;
  archiveMediaRepository: IArchiveMediaRepository;
  mediaAssetRepository: IMediaAssetRepository;
  archiveItemRepository: IArchiveItemRepository;
  eventRepository: IEventRepository;
  familyRelationshipRepository: IFamilyRelationshipRepository;
  familyPersonRepository: IFamilyPersonRepository;
  personFraternalRecordRepository: IPersonFraternalRecordRepository;
  /**
   * Jornadas filosóficas lançadas pela Secretaria (20/12/2026): quando há
   * lançamento visível, o grau filosófico do perfil é o maior deles, e o
   * que o Irmão declarou vale só sem lançamento. Opcional para não quebrar
   * montagens antigas (sem ele, vale o declarado).
   */
  philosophicalJourneyRepository?: IPhilosophicalJourneyRepository;
}

/** Maior grau REAA (4 a 33) entre as jornadas visíveis, ou `null`. */
export function grauFilosoficoDasJornadas(
  jornadas: ReadonlyArray<{ grau: string | null; visivel: boolean; deletedAt?: Date | null }>,
): number | null {
  let maior: number | null = null;
  for (const jornada of jornadas) {
    if (!jornada.visivel || jornada.deletedAt) continue;
    const numero = Number((jornada.grau ?? '').match(/\d+/)?.[0]);
    if (Number.isInteger(numero) && numero >= 4 && numero <= 33) {
      maior = maior === null ? numero : Math.max(maior, numero);
    }
  }
  return maior;
}

/**
 * Perfil de terceiro na Central — regra central desta fase: todo Irmão
 * institucional não excluído tem uma ficha que abre (nunca 404), mesmo sem
 * nenhum conteúdo voluntário publicado. `null` fica reservado só pra "esse
 * Irmão não existe neste tenant" (Irmão não encontrado, outro tenant, ou
 * excluído) — nunca mais representa "não publicou"/"suspenso", que agora é
 * uma ficha institucional normal com os blocos voluntários vazios (mesmo
 * tratamento pro titular que nunca publicou e pro suspenso pela
 * Administração — nunca revela qual dos dois é, requisito de privacidade
 * explícito).
 */
export class GetPublicMemberProfileUseCase {
  constructor(private readonly deps: GetPublicMemberProfileDeps) {}

  async execute(
    ctx: AuthContext,
    targetMemberId: string,
  ): Promise<Result<PublicMemberProfileDTO | null>> {
    requirePermission(ctx, 'memberDirectory:read');

    const member = await this.deps.memberRepository.findById(targetMemberId);
    if (!member || member.tenantId !== ctx.tenantId) {
      return ok(null);
    }
    // Cadastro técnico de conferência não é perfil de terceiro: só o
    // próprio usuário teste e quem edita cadastros abrem a sua ficha; para os
    // demais, não existe.
    if (
      member.contaTeste === true &&
      member.userId !== ctx.uid &&
      !hasPermission(ctx, 'member:update')
    ) {
      return ok(null);
    }

    const settings = await this.deps.publicationSettingsRepository.findByMemberId(
      ctx.tenantId,
      targetMemberId,
    );
    // `settings` passa direto pro DTO builder, sem colapsar pra `null` aqui
    // — `resolveEffectivePublication` (usada dentro de
    // `buildPublicMemberProfileDTO`) já trata `null` (nunca configurou) como
    // ABERTO por padrão e suspenso/despublicado explicitamente como
    // FECHADO; colapsar os dois pra `null` misturaria os dois casos.
    // `ok(null)` continua reservado só pra um Irmão que não existe neste
    // tenant (não encontrado/outro tenant/excluído).
    const effective = resolveEffectivePublication(settings);

    const profile = await this.deps.memberCentralProfileRepository.findByMemberId(
      ctx.tenantId,
      targetMemberId,
    );
    const dtoBase = buildPublicMemberProfileDTO(member, profile, settings);
    const jornadas = this.deps.philosophicalJourneyRepository
      ? await this.deps.philosophicalJourneyRepository
          .listByMemberId(ctx.tenantId, targetMemberId)
          .catch(() => [])
      : [];
    const grauDaSecretaria = grauFilosoficoDasJornadas(jornadas);
    const dto =
      grauDaSecretaria !== null ? { ...dtoBase, grauFilosofico: grauDaSecretaria } : dtoBase;

    // Trajetória institucional — mesmo recorte do Acervo VL6 (registro da
    // Loja, não preferência pessoal), por isso não passa pelos blocos de
    // `PublicationSettings`: todo Irmão institucional tem sua trajetória
    // exibida, publicado ou não. Cargos de Diretoria e comissões são dois
    // registros distintos (`ICommitteeRepository` não deriva de
    // `IMemberPositionHistoryRepository`), por isso duas chamadas.
    const [
      cargos,
      comissoes,
      familia,
      irmaosGemeos,
      ceremonyEventIds,
      vigenteSituationRecord,
      tenant,
      immediateFamilyAffiliations,
      filiacaoMaconica,
    ] = await Promise.all([
      getMemberJourneyCargos(this.deps, targetMemberId),
      getMemberJourneyCommittees(this.deps, ctx.tenantId, targetMemberId),
      buildPublicFamiliaLegado(this.deps, ctx.tenantId, targetMemberId),
      getCeremonyMates(this.deps, member),
      getMemberCeremonyEventIds(this.deps, member),
      this.deps.memberSituationRecordRepository.findVigenteByMemberId(targetMemberId),
      // `Tenant.id === tenantId` sempre (docs/architecture/03-modelo-dados.md)
      // — não existe entidade "Loja" própria, então o nome/Oriente exibidos
      // no card de identidade vêm do próprio tenant.
      this.deps.tenantRepository.findById(ctx.tenantId),
      // Afiliação paramaçônica de cônjuge/filhos — cruza com Família e
      // Legado (ver comentário de `resolveImmediateFamilyAffiliations`).
      resolveImmediateFamilyAffiliations(this.deps, ctx.tenantId, targetMemberId, [
        member.conjugeNome,
        ...member.filhos.map((filho) => filho.nome),
      ]),
      buildFiliacaoMaconica(this.deps, ctx.tenantId, targetMemberId).catch(() => null),
    ]);

    // O fim da trajetória — só existe pra situação terminal, e só com o
    // registro certo (o motivo real, não presumido do `situacao` sozinho).
    const encerramento =
      TERMINAL_MEMBER_SITUATION_STATUSES.includes(member.situacao) &&
      vigenteSituationRecord?.situacao === member.situacao
        ? {
            situacao: vigenteSituationRecord.situacao,
            motivo: vigenteSituationRecord.motivo,
            motivoOutroDescricao: vigenteSituationRecord.motivoOutroDescricao,
            dataInicio: vigenteSituationRecord.dataInicio,
          }
        : null;

    // Memória fotográfica — ponte Diretório → Acervo (Fase B). Ao contrário
    // da trajetória institucional, é claramente preferência do titular, por
    // isso passa pelo bloco `memoriaFotografica`. Filtro deliberadamente
    // conservador: só publicado e nunca nível "administracao", mesmo para
    // quem vê o Diretório com sessão de Administrador — o Acervo VL6 é a
    // superfície certa para mídia restrita, não o perfil público.
    let memoriaFotografica: PublicMemberProfileDTO['memoriaFotografica'] = null;
    if (effective.blocks.memoriaFotografica) {
      const taggedMedia = await this.deps.archiveMediaRepository.findByPessoaIdentificada(
        ctx.tenantId,
        targetMemberId,
      );
      const publishedMedia = taggedMedia.filter(
        (media) =>
          media.mediaType === 'foto' &&
          media.publicacaoStatus === 'publicado' &&
          media.accessLevel !== 'administracao',
      );
      const assets = await Promise.all(
        publishedMedia.map((media) => this.deps.mediaAssetRepository.findById(media.mediaAssetId)),
      );
      memoriaFotografica = publishedMedia
        .map((media, index) => {
          const asset = assets[index];
          if (!asset || asset.deletedAt) return null;
          return {
            id: media.id,
            src: `/api/archive-media/${media.id}`,
            caption: media.caption ?? asset.originalName,
          };
        })
        .filter((entry): entry is { id: string; src: string; caption: string } => entry !== null);
    }

    // Escolha única do Irmão (20/12/2026): sem autorização, cunhada, filhos
    // e Família e Legado não aparecem para os outros Irmãos. O próprio
    // Irmão continua vendo; a Administração vê no bloco Dados do cadastro.
    if (member.familiaVisivelIrmaos === false && member.userId !== ctx.uid) {
      return ok({
        ...dto,
        loja: tenant?.nome ?? null,
        oriente: tenant?.endereco
          ? [tenant.endereco.cidade, tenant.endereco.estado].filter(Boolean).join(' — ') || null
          : null,
        conjuge: null,
        filhos: [],
        trajetoria: {
          dataIniciacao: member.dataIniciacao,
          dataElevacao: member.dataElevacao,
          dataExaltacao: member.dataExaltacao,
          origem: origemMaconica(member),
          ceremonyEventIds,
          cargos,
          comissoes,
          encerramento,
        },
        memoriaFotografica,
        familia: null,
        filiacaoMaconica,
        irmaosGemeos,
      });
    }

    return ok({
      ...dto,
      loja: tenant?.nome ?? null,
      oriente: tenant?.endereco
        ? [tenant.endereco.cidade, tenant.endereco.estado].filter(Boolean).join(' — ') || null
        : null,
      conjuge: dto.conjuge && {
        ...dto.conjuge,
        afiliacaoParamaconica: dto.conjuge.nome
          ? (immediateFamilyAffiliations.get(dto.conjuge.nome) ?? null)
          : null,
      },
      filhos: dto.filhos.map((filho) => ({
        ...filho,
        afiliacaoParamaconica: immediateFamilyAffiliations.get(filho.nome) ?? null,
      })),
      trajetoria: {
        dataIniciacao: member.dataIniciacao,
        dataElevacao: member.dataElevacao,
        dataExaltacao: member.dataExaltacao,
        origem: origemMaconica(member),
        ceremonyEventIds,
        cargos,
        comissoes,
        encerramento,
      },
      memoriaFotografica,
      familia,
      filiacaoMaconica,
      irmaosGemeos,
    });
  }
}

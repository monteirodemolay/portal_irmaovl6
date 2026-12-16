import type { AuthContext } from '../../../shared/auth-context';
import { requirePermission } from '../../../shared/auth-context';
import type { IClock, IIdGenerator } from '../../../shared/ports';
import { NotFoundError, err, ok, type Result } from '../../../shared/result';
import type { IEventRepository } from '../../agenda/repositories/event.repository';
import type { IMemberRepository } from '../../membership/repositories/member.repository';
import type { ArchiveContribution } from '../entities/archive-contribution.entity';
import type { ArchiveItem } from '../entities/archive-item.entity';
import type { ArchiveMedia } from '../entities/archive-media.entity';
import type { MediaAsset } from '../entities/media-asset.entity';
import type { IArchiveContributionRepository } from '../repositories/archive-contribution.repository';
import type { IArchiveItemRepository } from '../repositories/archive-item.repository';
import type { IArchiveMediaRepository } from '../repositories/archive-media.repository';
import type { IMediaAssetRepository } from '../repositories/media-asset.repository';

export interface ModerateArchiveContributionDeps {
  archiveContributionRepository: IArchiveContributionRepository;
  clock: IClock;
  /**
   * Dependências para publicar a foto aprovada no álbum do evento.
   * Opcionais para não quebrar construções antigas/testes: sem elas,
   * aprovar continua só mudando o status, como antes.
   */
  eventRepository?: IEventRepository;
  memberRepository?: IMemberRepository;
  archiveItemRepository?: IArchiveItemRepository;
  archiveMediaRepository?: IArchiveMediaRepository;
  mediaAssetRepository?: IMediaAssetRepository;
  idGenerator?: IIdGenerator;
}

export interface ModerateArchiveContributionOptions {
  /** Correção de vínculo feita pela curadoria: evento correto da foto. */
  eventId?: string | null;
}

/**
 * Aprova ou rejeita uma contribuição — nunca soft-deleta: o Irmão precisa
 * continuar vendo o próprio envio e, se rejeitado, o motivo, em "Minhas
 * contribuições".
 *
 * Foto enviada para um evento específico, ao ser aprovada, é publicada no
 * álbum daquele evento no Acervo (ArchiveItem + MediaAsset + ArchiveMedia
 * publicados), com o Irmão como autor. Contribuições sem evento mantêm o
 * comportamento anterior: aprovar não cria item formal automaticamente.
 */
export class ModerateArchiveContributionUseCase {
  constructor(private readonly deps: ModerateArchiveContributionDeps) {}

  async execute(
    ctx: AuthContext,
    contributionId: string,
    aprovar: boolean,
    motivoRejeicao: string | null,
    options: ModerateArchiveContributionOptions = {},
  ): Promise<Result<ArchiveContribution>> {
    requirePermission(ctx, 'archiveContribution:manage');

    const contribution = await this.deps.archiveContributionRepository.findById(contributionId);
    if (!contribution || contribution.tenantId !== ctx.tenantId) {
      return err(new NotFoundError('ArchiveContribution', contributionId));
    }

    const now = this.deps.clock.now();
    const eventId =
      options.eventId !== undefined ? options.eventId : (contribution.eventId ?? null);

    let archiveMediaId = contribution.archiveMediaId ?? null;
    if (aprovar && eventId && contribution.arquivoUrl && !archiveMediaId) {
      archiveMediaId = await this.publishToEventAlbum(ctx, contribution, eventId, now);
    }

    const updated: ArchiveContribution = {
      ...contribution,
      eventId,
      archiveMediaId,
      moderacaoStatus: aprovar ? 'aprovada' : 'rejeitada',
      motivoRejeicao: aprovar ? null : motivoRejeicao,
      moderadoPor: ctx.uid,
      moderadoEm: now,
      updatedAt: now,
      updatedBy: ctx.uid,
    };
    await this.deps.archiveContributionRepository.update(updated);
    return ok(updated);
  }

  /**
   * Publica a foto aprovada no álbum do evento reaproveitando as coleções
   * canônicas do Acervo. Retorna o `ArchiveMedia.id` criado, ou `null`
   * quando faltam dependências/evento — nesse caso a aprovação vale como
   * antes e a incorporação continua manual, sem perder a foto.
   */
  private async publishToEventAlbum(
    ctx: AuthContext,
    contribution: ArchiveContribution,
    eventId: string,
    now: Date,
  ): Promise<string | null> {
    const {
      eventRepository,
      memberRepository,
      archiveItemRepository,
      archiveMediaRepository,
      mediaAssetRepository,
      idGenerator,
    } = this.deps;
    if (
      !eventRepository ||
      !archiveItemRepository ||
      !archiveMediaRepository ||
      !mediaAssetRepository ||
      !idGenerator
    ) {
      return null;
    }

    const event = await eventRepository.findById(eventId);
    if (!event || event.tenantId !== ctx.tenantId || event.deletedAt) return null;

    const member = memberRepository ? await memberRepository.findById(contribution.memberId) : null;

    // Reaproveita um item publicado do evento quando já existe, para a
    // foto entrar no mesmo álbum; senão cria o item do evento publicado.
    const existingItems = await archiveItemRepository.findByEventId(eventId);
    let item = existingItems.find(
      (candidate) =>
        candidate.tenantId === ctx.tenantId &&
        !candidate.deletedAt &&
        candidate.publicacaoStatus === 'publicado',
    );
    if (!item) {
      item = {
        id: idGenerator.next(),
        tenantId: ctx.tenantId,
        eventId,
        boardTermId: event.boardTermId,
        titulo: event.titulo,
        tipo: 'fotografia',
        descricao: null,
        publicacaoStatus: 'publicado',
        nivelAcesso: event.nivelAcesso,
        capaMediaId: null,
        createdAt: now,
        updatedAt: now,
        createdBy: ctx.uid,
        updatedBy: ctx.uid,
        deletedAt: null,
        status: 'active',
        ativo: true,
      } satisfies ArchiveItem;
      await archiveItemRepository.create(item);
    }

    const existingMedia = await archiveMediaRepository.findByArchiveItemId(item.id);
    const order = existingMedia.reduce((max, media) => Math.max(max, media.order), -1) + 1;

    const fileName = contribution.arquivoNome ?? 'foto-do-irmao.jpg';
    const extension = fileName.includes('.') ? (fileName.split('.').pop() ?? '') : '';
    const asset: MediaAsset = {
      id: idGenerator.next(),
      tenantId: ctx.tenantId,
      originalName: fileName,
      normalizedName: fileName,
      mimeType: contribution.arquivoTipo ?? 'image/jpeg',
      extension,
      size: contribution.tamanhoBytes ?? 0,
      sha256: contribution.arquivoSha256 ?? '',
      // Envios novos ficam no Wix Media (chave `wix:<id>`); os antigos, no Vercel Blob.
      provider: contribution.arquivoPath?.startsWith('wix:') ? 'wix_media' : 'vercel_blob',
      storageKey: contribution.arquivoPath ?? contribution.arquivoUrl ?? '',
      processingStatus: 'concluido',
      width: contribution.largura ?? null,
      height: contribution.altura ?? null,
      duration: null,
      createdAt: now,
      updatedAt: now,
      createdBy: ctx.uid,
      updatedBy: ctx.uid,
      deletedAt: null,
      status: 'active',
      ativo: true,
    };
    await mediaAssetRepository.create(asset);

    const media: ArchiveMedia = {
      id: idGenerator.next(),
      tenantId: ctx.tenantId,
      eventId,
      boardTermId: event.boardTermId,
      archiveItemId: item.id,
      mediaAssetId: asset.id,
      mediaType: 'foto',
      documentType: null,
      role: null,
      order,
      caption: contribution.descricao || null,
      altText: contribution.titulo || null,
      isCover: false,
      isFeatured: false,
      accessLevel: event.nivelAcesso,
      allowDownload: false,
      publicacaoStatus: 'publicado',
      autor: member?.nomeCompleto ?? null,
      tags: [],
      createdAt: now,
      updatedAt: now,
      createdBy: ctx.uid,
      updatedBy: ctx.uid,
      deletedAt: null,
      status: 'active',
      ativo: true,
    };
    await archiveMediaRepository.create(media);
    return media.id;
  }
}

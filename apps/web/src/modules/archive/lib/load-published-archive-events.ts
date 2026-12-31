import { acontecimentoPublicado } from '@vl6/domain';
import 'server-only';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import type { ArchiveMediaCounts, AuthContext, Role } from '@vl6/domain';
import type { AccessLevel, ArchiveMediaTypeKey } from '@vl6/shared';
import { createServerContainer, type ServerContainer } from '@vl6/infra';
import { TAG_ACERVO_DO_PORTAL } from '@/lib/public-site/invalidar-site-publico';
import { isAccessLevelVisible } from './access-level-visibility';

/**
 * Base do Acervo publicado, lida do banco uma vez e guardada para todos os
 * Irmãos (pedido de Luís, 20/12/2026, para o Firestore não passar da cota
 * grátis). Antes, cada visita a Fotografias, Audiovisual, Documentos e à
 * página do Acervo lia até 2.000 itens, o evento e as mídias de cada um.
 * Guarda tudo o que está publicado, sem filtrar por perfil; o filtro de
 * quem pode ver (`isAccessLevelVisible`) continua a cada visita, para cada
 * Irmão. Renova quando algo do Acervo, da agenda ou das Notícias muda
 * (`invalidarSitePublico` ou `invalidarAcervoDoPortal`) ou, por segurança,
 * depois de 1 hora.
 */
interface BaseMidia {
  id: string;
  mediaType: ArchiveMediaTypeKey;
  isCover: boolean;
  accessLevel: AccessLevel;
  caption: string | null;
  allowDownload: boolean;
  createdAt: string;
  /** Só para documentos: nome original e tipo do arquivo. */
  arquivo: { originalName: string; mimeType: string } | null;
}

interface BaseItem {
  nivelAcesso: AccessLevel;
  evento: { id: string; titulo: string; local: string; dataInicio: string };
  midias: BaseMidia[];
}

async function lerAcervoPublicado(tenantId: string): Promise<BaseItem[]> {
  const container = createServerContainer();
  const itemsPage = await container.repositories.archiveItem.findByTenant(tenantId, {
    limit: 2000,
  });
  const publicados = itemsPage.items.filter(
    (item) => !item.deletedAt && item.publicacaoStatus === 'publicado',
  );
  if (publicados.length === 0) return [];

  const [eventos, midiasPorItem] = await Promise.all([
    Promise.all(publicados.map((item) => container.repositories.event.findById(item.eventId))),
    Promise.all(
      publicados.map((item) => container.repositories.archiveMedia.findByArchiveItemId(item.id)),
    ),
  ]);

  const base: BaseItem[] = [];
  for (const [index, item] of publicados.entries()) {
    const evento = eventos[index];
    if (
      !evento ||
      evento.tenantId !== tenantId ||
      evento.deletedAt ||
      !acontecimentoPublicado(evento)
    )
      continue;
    const midias = (midiasPorItem[index] ?? []).filter(
      (media) => !media.deletedAt && media.publicacaoStatus === 'publicado',
    );
    if (midias.length === 0) continue;
    const arquivos = await Promise.all(
      midias.map((media) =>
        media.mediaType === 'documento'
          ? container.repositories.mediaAsset.findById(media.mediaAssetId)
          : Promise.resolve(null),
      ),
    );
    base.push({
      nivelAcesso: item.nivelAcesso,
      evento: {
        id: evento.id,
        titulo: evento.titulo,
        local: evento.local,
        dataInicio: evento.dataInicio.toISOString(),
      },
      midias: midias.map((media, i) => {
        const asset = arquivos[i];
        return {
          id: media.id,
          mediaType: media.mediaType,
          isCover: media.isCover,
          accessLevel: media.accessLevel,
          caption: media.caption,
          allowDownload: media.allowDownload,
          createdAt: media.createdAt.toISOString(),
          arquivo:
            asset && !asset.deletedAt
              ? { originalName: asset.originalName, mimeType: asset.mimeType }
              : null,
        };
      }),
    });
  }
  return base;
}

const lerAcervoPublicadoCompartilhado = unstable_cache(
  lerAcervoPublicado,
  ['portal-acervo-publicado-v1'],
  { revalidate: 60 * 60, tags: [TAG_ACERVO_DO_PORTAL] },
);

const acervoPublicado = cache((tenantId: string) => lerAcervoPublicadoCompartilhado(tenantId));

export interface PublishedArchiveEventCard {
  eventId: string;
  titulo: string;
  local: string;
  dataInicio: Date;
  counts: ArchiveMediaCounts;
  /** Capa (miniatura de foto marcada `isCover`, ou a primeira foto publicada). */
  coverSrc: string | null;
}

/**
 * Um card por Evento com conteúdo publicado no Acervo VL6 (Central de
 * Publicação, Fases 2-3) — a peça que faltava pras listagens "Fotos e
 * Vídeos"/"Documentos" (docs/architecture/11-acervo-vl6.md): elas só
 * liam os modelos legados (`GalleryAlbum`/`FileAsset`), então tudo
 * publicado pela Central de Publicação ficava "invisível" ali, só
 * alcançável por quem já sabia ir direto em `/acervo/eventos`. Mesma
 * filtragem de `loadEventAlbum`/`loadArchiveSearchResults` (publicado +
 * nível de acesso visível à sessão), agrupada por Evento em vez de por
 * `ArchiveItem` — um Evento pode ter mais de um item (ex.: fotos e
 * documentos cadastrados em lotes separados).
 */
export async function loadPublishedArchiveEventCards(
  _container: ServerContainer,
  authContext: AuthContext,
  role: Role | null,
): Promise<PublishedArchiveEventCard[]> {
  const visibility = { authenticated: true, role };
  const base = await acervoPublicado(authContext.tenantId);
  const cardByEventId = new Map<string, PublishedArchiveEventCard>();

  for (const item of base) {
    if (!isAccessLevelVisible(item.nivelAcesso, visibility)) continue;
    const media = item.midias.filter((candidate) =>
      isAccessLevelVisible(candidate.accessLevel, visibility),
    );
    if (media.length === 0) continue;

    const card = cardByEventId.get(item.evento.id) ?? {
      eventId: item.evento.id,
      titulo: item.evento.titulo,
      local: item.evento.local,
      dataInicio: new Date(item.evento.dataInicio),
      counts: { foto: 0, video: 0, audio: 0, documento: 0 },
      coverSrc: null,
    };
    for (const item2 of media) {
      card.counts[item2.mediaType] += 1;
      if (item2.mediaType === 'foto' && (item2.isCover || !card.coverSrc)) {
        card.coverSrc = `/api/archive-media/${item2.id}`;
      }
    }
    cardByEventId.set(item.evento.id, card);
  }

  return [...cardByEventId.values()].sort(
    (a, b) => b.dataInicio.getTime() - a.dataInicio.getTime(),
  );
}

export interface PublishedArchiveDocument {
  id: string;
  eventId: string;
  eventTitulo: string;
  titulo: string;
  caption: string | null;
  mimeType: string;
  src: string;
  allowDownload: boolean;
  createdAt: Date;
}

/**
 * Um item por documento publicado via Central de Publicação (mesma
 * filtragem/motivo de `loadPublishedArchiveEventCards`, granularidade
 * diferente: aqui cada `ArchiveMedia` do tipo `documento` vira um item
 * próprio na listagem "Documentos", não agrupado por Evento — mais perto
 * de como `FileAsset` já aparece ali.
 */
export async function loadPublishedArchiveDocuments(
  _container: ServerContainer,
  authContext: AuthContext,
  role: Role | null,
): Promise<PublishedArchiveDocument[]> {
  const visibility = { authenticated: true, role };
  const base = await acervoPublicado(authContext.tenantId);

  return base
    .filter((item) => isAccessLevelVisible(item.nivelAcesso, visibility))
    .flatMap((item) =>
      item.midias
        .filter(
          (media) =>
            media.mediaType === 'documento' &&
            media.arquivo !== null &&
            isAccessLevelVisible(media.accessLevel, visibility),
        )
        .map((media) => {
          const document: PublishedArchiveDocument = {
            id: media.id,
            eventId: item.evento.id,
            eventTitulo: item.evento.titulo,
            titulo: media.caption ?? media.arquivo!.originalName,
            caption: media.caption,
            mimeType: media.arquivo!.mimeType,
            src: `/api/archive-media/${media.id}`,
            allowDownload: media.allowDownload,
            createdAt: new Date(media.createdAt),
          };
          return document;
        }),
    )
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

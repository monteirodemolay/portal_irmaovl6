import { acontecimentoPublicado } from '@vl6/domain';
import 'server-only';
import type { AuthContext, Role } from '@vl6/domain';
import { hasPermission } from '@vl6/domain';
import type { ServerContainer } from '@vl6/infra';
import { BRAZIL_TIME_ZONE } from '@vl6/shared';
import { isAccessLevelVisible } from './access-level-visibility';
import { archiveItemHref, buildArchiveItemId } from './archive-item-id';
import type { ArchiveSearchResult } from './archive-search-match';
import { editorialHref } from '@/modules/content/lib/palavra-do-veneravel';

function formatEventResultDate(dataInicio: Date): string {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: BRAZIL_TIME_ZONE,
  }).format(dataInicio);
}

export {
  ARCHIVE_SEARCH_KINDS,
  ARCHIVE_SEARCH_KIND_LABELS,
  matchesArchiveSearch,
  normalizeSearchText,
  type ArchiveSearchKind,
  type ArchiveSearchResult,
} from './archive-search-match';
import { listarNoticiasPublicadas } from '@/lib/content/noticias-publicadas';

/**
 * Busca federada do Acervo VL6. O acontecimento é a fonte histórica; seus
 * derivados aparecem como conteúdo sem criar duas memórias concorrentes.
 *
 * Fontes legadas continuam preservadas, mas deixam de aparecer como um
 * segundo registro assim que existe `ArchiveItem` canônico com o respectivo
 * campo de proveniência. Assim a migração pode ser gradual e verificável.
 */
export async function loadArchiveSearchResults(
  authContext: AuthContext,
  container: ServerContainer,
  role: Role | null = null,
): Promise<ArchiveSearchResult[]> {
  const visibility = { authenticated: true, role };
  const canReadFiles = hasPermission(authContext, 'file:read');
  const canReadLibrary = hasPermission(authContext, 'libraryItem:read');
  const canReadGallery = hasPermission(authContext, 'gallery:read');
  const canReadCatalog = hasPermission(authContext, 'archiveCatalog:read');
  const canReadArchiveItem = hasPermission(authContext, 'archiveItem:read');

  const [filesPage, libraryItems, albums, catalogEntries, archiveItemsPage, newsPage] =
    await Promise.all([
      canReadFiles || canReadLibrary
        ? container.useCases.listAllFileAssets.execute(authContext, { limit: 200 })
        : Promise.resolve({ items: [], nextCursor: null, hasMore: false }),
      canReadLibrary
        ? container.repositories.libraryItem.listByTenant(authContext.tenantId)
        : Promise.resolve([]),
      canReadGallery
        ? container.useCases.listGalleryAlbums.execute(authContext)
        : Promise.resolve([]),
      canReadCatalog
        ? container.repositories.archiveCatalogEntry.listByTenant(authContext.tenantId)
        : Promise.resolve([]),
      canReadArchiveItem
        ? container.repositories.archiveItem.findByTenant(authContext.tenantId, { limit: 500 })
        : Promise.resolve({ items: [], nextCursor: null, hasMore: false }),
      listarNoticiasPublicadas(authContext.tenantId).then((items) => ({ items })),
    ]);

  const catalogTextByOrigemId = new Map(
    catalogEntries
      .filter((entry) => entry.publicado)
      .map((entry) => [
        entry.origemId,
        [entry.tituloCurado, entry.contextoHistorico, ...entry.tags].filter(Boolean).join(' '),
      ]),
  );

  const migratedFileIds = new Set(
    archiveItemsPage.items
      .filter((item) => !item.deletedAt)
      .map((item) => item.origemFileAssetId)
      .filter((id): id is string => Boolean(id)),
  );
  const migratedGalleryAlbumIds = new Set(
    archiveItemsPage.items
      .filter((item) => !item.deletedAt)
      .map((item) => item.origemGalleryAlbumId)
      .filter((id): id is string => Boolean(id)),
  );

  const fileById = new Map(filesPage.items.map((file) => [file.id, file]));
  const libraryFileIds = new Set(
    libraryItems.map((item) => item.fileId).filter((id): id is string => Boolean(id)),
  );

  const documentResults: ArchiveSearchResult[] = filesPage.items
    .filter(
      (file) => file.publicado && !libraryFileIds.has(file.id) && !migratedFileIds.has(file.id),
    )
    .map((file) => ({
      id: file.id,
      kind: 'documento',
      title: file.titulo,
      description: file.descricao || 'Documento institucional do Acervo VL6.',
      href: archiveItemHref('file', file.id),
      compositeId: buildArchiveItemId('file', file.id),
      createdAt: file.createdAt,
      catalogText: catalogTextByOrigemId.get(buildArchiveItemId('file', file.id)) ?? null,
      imageUrl: null,
    }));

  const libraryResults: ArchiveSearchResult[] = libraryItems.flatMap((item) => {
    const file = item.fileId ? fileById.get(item.fileId) : null;
    return [
      {
        id: item.id,
        kind: 'biblioteca' as const,
        title: item.titulo ?? file?.titulo ?? 'Obra da Biblioteca',
        description:
          item.sinopse ?? file?.descricao ?? 'Estudo e leitura selecionada para os Irmãos.',
        href: `/acervo/biblioteca/${item.id}`,
        compositeId: buildArchiveItemId('library', item.id),
        createdAt: item.createdAt,
        catalogText: catalogTextByOrigemId.get(buildArchiveItemId('library', item.id)) ?? null,
        imageUrl: item.capaUrl ?? file?.urlMiniatura ?? null,
      },
    ];
  });

  const galleryResults: ArchiveSearchResult[] = albums
    .filter((album) => !migratedGalleryAlbumIds.has(album.id))
    .map((album) => ({
      id: album.id,
      kind: 'fotografia',
      title: album.titulo,
      description: `${album.categoria} · registro da Loja`,
      href: archiveItemHref('gallery-album', album.id),
      compositeId: buildArchiveItemId('gallery-album', album.id),
      createdAt: album.createdAt,
      catalogText: catalogTextByOrigemId.get(buildArchiveItemId('gallery-album', album.id)) ?? null,
      imageUrl: album.capaUrl,
    }));

  const publishedArchiveItems = archiveItemsPage.items.filter(
    (item) =>
      !item.deletedAt &&
      item.publicacaoStatus === 'publicado' &&
      !item.origemNewsId &&
      isAccessLevelVisible(item.nivelAcesso, visibility),
  );
  const [archiveItemEvents, archiveItemMedias] = await Promise.all([
    Promise.all(
      publishedArchiveItems.map((item) => container.repositories.event.findById(item.eventId)),
    ),
    Promise.all(
      publishedArchiveItems.map((item) =>
        container.repositories.archiveMedia.findByArchiveItemId(item.id),
      ),
    ),
  ]);

  const eventsWithVisibleContent = new Set<string>();

  const eventResults: ArchiveSearchResult[] = publishedArchiveItems.flatMap((item, index) => {
    const event = archiveItemEvents[index];
    if (
      !event ||
      event.tenantId !== authContext.tenantId ||
      event.deletedAt ||
      !acontecimentoPublicado(event)
    )
      return [];
    const visibleMedia = (archiveItemMedias[index] ?? []).filter(
      (media) =>
        !media.deletedAt &&
        media.publicacaoStatus === 'publicado' &&
        isAccessLevelVisible(media.accessLevel, visibility),
    );

    if (visibleMedia.length === 0) return [];
    eventsWithVisibleContent.add(event.id);

    const captions = visibleMedia
      .map((media) => media.caption)
      .filter(Boolean)
      .join(' ');
    const coverPhoto =
      visibleMedia.find((media) => media.mediaType === 'foto' && media.isCover) ??
      visibleMedia.find((media) => media.mediaType === 'foto');
    return [
      {
        id: item.id,
        kind: 'evento' as const,
        title: item.titulo,
        description: `${formatEventResultDate(event.dataInicio)} · ${event.local}`,
        href: `/acervo/eventos/${event.id}`,
        compositeId: buildArchiveItemId('archive-item', item.id),
        createdAt: item.createdAt,
        catalogText: [item.descricao, captions].filter(Boolean).join(' ') || null,
        imageUrl: coverPhoto ? `/api/archive-media/${coverPhoto.id}` : null,
      },
    ];
  });

  const newsResults: ArchiveSearchResult[] = newsPage.items
    .filter((news) => !news.eventId || !eventsWithVisibleContent.has(news.eventId))
    .map((news) => ({
      id: news.id,
      kind: 'noticia',
      title: news.titulo,
      description: [
        'Memória editorial',
        news.dataPublicacao ? formatEventResultDate(news.dataPublicacao) : null,
        news.categoria,
      ]
        .filter(Boolean)
        .join(' · '),
      href: editorialHref(news),
      compositeId: `news_${news.id}`,
      createdAt: news.dataPublicacao ?? news.createdAt,
      catalogText: [news.subtitulo, news.conteudoHtml.replace(/<[^>]*>/g, ' ')]
        .filter(Boolean)
        .join(' '),
      imageUrl: news.imagemCapaUrl,
    }));

  return [
    ...documentResults,
    ...libraryResults,
    ...galleryResults,
    ...eventResults,
    ...newsResults,
  ];
}

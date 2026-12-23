import 'server-only';
import { hasPermission, type AuthContext, type BoardTerm, type Role } from '@vl6/domain';
import type { ServerContainer } from '@vl6/infra';
import {
  EVENT_KIND_LABELS,
  getBoardPositionHierarchyRank,
  getBoardPositionOrdinalLabel,
} from '@vl6/shared';
import { loadAlbunsDeNoticias } from './albuns-de-noticias';
import { archiveItemHref } from './archive-item-id';
import { loadEventArchiveSummary } from './load-event-album';
import {
  loadPublishedArchiveDocuments,
  loadPublishedArchiveEventCards,
} from './load-published-archive-events';
import {
  formatoDoArquivo,
  MEMORIA_BASE,
  type EntradaLinhaDoTempo,
  type MemoriaAlbum,
  type MemoriaDocumento,
} from './memoria-portas';

// Carregadores da Memória da Loja em portas (fase 2, 21/12/2026). Leem as
// mesmas fontes e com as mesmas permissões das telas antigas do Acervo
// (/acervo/fotografias, /audiovisual, /documentos, /linha-do-tempo,
// /gestoes): nada novo fica visível, só muda onde aparece.

interface Sessao {
  authContext: AuthContext;
  role: Role | null;
}

/** Álbuns por evento, álbuns antigos da Galeria ainda não migrados e vídeos avulsos. */
export async function loadMemoriaAlbuns(
  container: ServerContainer,
  sessao: Sessao,
): Promise<MemoriaAlbum[]> {
  const ctx = sessao.authContext;
  if (!hasPermission(ctx, 'gallery:read')) return [];
  const [albunsAntigos, eventos, itens, arquivos, daNoticias] = await Promise.all([
    container.useCases.listGalleryAlbums.execute(ctx),
    loadPublishedArchiveEventCards(container, ctx, sessao.role),
    container.repositories.archiveItem.findByTenant(ctx.tenantId, { limit: 500 }),
    hasPermission(ctx, 'file:read')
      ? container.useCases.listAllFileAssets.execute(ctx, { limit: 200 })
      : Promise.resolve({ items: [] as Array<never> }),
    loadAlbunsDeNoticias(ctx.tenantId).catch(() => []),
  ]);
  const vivos = itens.items.filter((item) => !item.deletedAt);
  const albunsMigrados = new Set(
    vivos.map((item) => item.origemGalleryAlbumId).filter((id): id is string => Boolean(id)),
  );
  const arquivosMigrados = new Set(
    vivos.map((item) => item.origemFileAssetId).filter((id): id is string => Boolean(id)),
  );
  const deEventos: MemoriaAlbum[] = eventos
    .filter((e) => e.counts.foto + e.counts.video > 0)
    .map((e) => ({
      key: `evento-${e.eventId}`,
      href: `${MEMORIA_BASE}/fotos/${e.eventId}`,
      titulo: e.titulo,
      data: new Date(e.dataInicio),
      capa: e.coverSrc,
      fotos: e.counts.foto,
      videos: e.counts.video,
    }));
  // Notícia com galeria entra como álbum próprio só quando o Evento dela
  // ainda não tem álbum no Acervo (23/12/2026), para não repetir.
  const eventosComAlbum = new Set(deEventos.map((a) => a.key.slice('evento-'.length)));
  const titulosComAlbum = new Set(deEventos.map((a) => a.titulo.trim().toLowerCase()));
  const deNoticias: MemoriaAlbum[] = daNoticias
    .filter((n) => !(n.eventId && eventosComAlbum.has(n.eventId)))
    .filter((n) => !titulosComAlbum.has(n.titulo.trim().toLowerCase()))
    .map((n) => ({
      key: `noticia-${n.newsId}`,
      href: `${MEMORIA_BASE}/fotos/noticia/${n.slug}`,
      titulo: n.titulo,
      data: new Date(n.data),
      capa: n.capa,
      fotos: n.fotos.length,
      videos: 0,
    }));
  const antigos: MemoriaAlbum[] = albunsAntigos
    .filter((album) => !albunsMigrados.has(album.id))
    .map((album) => ({
      key: `album-${album.id}`,
      href: archiveItemHref('gallery-album', album.id),
      titulo: album.titulo,
      data: new Date(album.dataEvento),
      capa: album.capaUrl,
      fotos: null,
      videos: 0,
    }));
  const videosAvulsos: MemoriaAlbum[] = arquivos.items
    .filter((f) => f.publicado && f.tipo === 'video' && !arquivosMigrados.has(f.id))
    .map((f) => ({
      key: `video-${f.id}`,
      href: `/api/files/${f.id}`,
      titulo: f.titulo,
      data: new Date(f.dataPublicacao ?? f.createdAt),
      capa: f.urlMiniatura,
      fotos: 0,
      videos: 1,
    }));
  return [...deEventos, ...deNoticias, ...antigos, ...videosAvulsos].sort(
    (a, b) => b.data.getTime() - a.data.getTime(),
  );
}

/** Documentos publicados (arquivos fora da Biblioteca) e os da Central de Publicação. */
export async function loadMemoriaDocumentos(
  container: ServerContainer,
  sessao: Sessao,
): Promise<MemoriaDocumento[]> {
  const ctx = sessao.authContext;
  if (!hasPermission(ctx, 'file:read')) return [];
  const [arquivos, categorias, biblioteca, daCentral] = await Promise.all([
    container.useCases.listAllFileAssets.execute(ctx, { limit: 200 }),
    container.useCases.listFileCategories.execute(ctx),
    container.repositories.libraryItem.listByTenant(ctx.tenantId),
    loadPublishedArchiveDocuments(container, ctx, sessao.role),
  ]);
  const nomeCategoria = new Map(categorias.map((c) => [c.id, c.nome]));
  const daBiblioteca = new Set(
    biblioteca.map((item) => item.fileId).filter((id): id is string => Boolean(id)),
  );
  const legados: MemoriaDocumento[] = arquivos.items
    .filter((f) => f.publicado && !daBiblioteca.has(f.id))
    .map((f) => ({
      id: `arquivo-${f.id}`,
      titulo: f.titulo,
      descricao: f.descricao ?? null,
      categoria: nomeCategoria.get(f.categoriaId) ?? 'Outros',
      data: new Date(f.dataPublicacao ?? f.createdAt),
      formato: formatoDoArquivo(f.tipo),
      href: `/api/files/${f.id}`,
      contexto: null,
    }));
  const publicados: MemoriaDocumento[] = daCentral.map((d) => ({
    id: `central-${d.id}`,
    titulo: d.titulo,
    descricao: d.caption,
    categoria: 'Eventos',
    data: new Date(d.createdAt),
    formato: formatoDoArquivo(d.mimeType),
    href: d.src,
    contexto: `Evento: ${d.eventTitulo}`,
  }));
  return [...legados, ...publicados].sort((a, b) => b.data.getTime() - a.data.getTime());
}

/** Gestões e eventos passados, como na Linha do Tempo antiga. */
export async function loadMemoriaLinhaDoTempo(
  container: ServerContainer,
  ctx: AuthContext,
): Promise<EntradaLinhaDoTempo[]> {
  const podeGestoes = hasPermission(ctx, 'boardTerm:read');
  const podeEventos = hasPermission(ctx, 'event:read');
  const [gestoes, eventos] = await Promise.all([
    podeGestoes ? container.repositories.boardTerm.listByTenant(ctx.tenantId) : Promise.resolve([]),
    podeEventos
      ? container.useCases.listAllEvents.execute(ctx, { limit: 200 })
      : Promise.resolve({ items: [] as Array<never> }),
  ]);
  const veneraveis = await Promise.all(
    gestoes.map(async (g) => {
      const atribuicao = await container.repositories.boardPositionAssignment
        .findByGestaoAndCargo(g.id, 'veneravel_mestre')
        .catch(() => null);
      if (!atribuicao) return null;
      const irmao = await container.repositories.member
        .findById(atribuicao.memberId)
        .catch(() => null);
      return irmao && !irmao.deletedAt ? irmao.nomeCompleto : null;
    }),
  );
  const agora = new Date();
  const passados = eventos.items
    .filter((e) => new Date(e.dataFim ?? e.dataInicio) < agora)
    .filter((e) => e.exibirNaLinhaDoTempo !== false);
  const resumos = await Promise.all(
    passados.map((e) => loadEventArchiveSummary(container, ctx.tenantId, e.id).catch(() => null)),
  );
  const entradasGestao: EntradaLinhaDoTempo[] = gestoes.map((g, i) => ({
    key: `gestao-${g.id}`,
    tipo: 'gestao',
    data: new Date(g.periodoInicio),
    titulo: g.nome,
    detalhe: periodo(g),
    href: `${MEMORIA_BASE}/gestoes/${g.id}`,
    veneravel: veneraveis[i] ?? null,
  }));
  const entradasEvento: EntradaLinhaDoTempo[] = passados.map((e, i) => ({
    key: `evento-${e.id}`,
    tipo: 'evento',
    data: new Date(e.dataInicio),
    titulo: e.titulo,
    detalhe: [EVENT_KIND_LABELS[e.tipo], e.local].filter(Boolean).join(' · '),
    href: resumos[i] ? `${MEMORIA_BASE}/fotos/${e.id}` : null,
  }));
  return [...entradasGestao, ...entradasEvento];
}

export interface CadeiraDaGestao {
  cargo: string;
  rotulo: string;
  memberId: string;
  nome: string;
  fotoUrl: string | null;
}

/** Administração de uma gestão, na ordem dos cargos. */
export async function loadCadeirasDaGestao(
  container: ServerContainer,
  gestao: BoardTerm,
): Promise<CadeiraDaGestao[]> {
  const atribuicoes = await container.repositories.boardPositionAssignment.listByGestao(gestao.id);
  const irmaos = await Promise.all(
    atribuicoes.map((a) => container.repositories.member.findById(a.memberId).catch(() => null)),
  );
  const contadores: Record<string, number> = {};
  return atribuicoes
    .map((a, i) => ({ a, irmao: irmaos[i] }))
    .filter(
      (x): x is { a: (typeof atribuicoes)[number]; irmao: NonNullable<(typeof irmaos)[number]> } =>
        Boolean(x.irmao && !x.irmao.deletedAt),
    )
    .sort((x, y) => {
      const dif =
        getBoardPositionHierarchyRank(x.a.cargo) - getBoardPositionHierarchyRank(y.a.cargo);
      return dif !== 0 ? dif : x.a.ordem - y.a.ordem;
    })
    .map(({ a, irmao }) => {
      contadores[a.cargo] = (contadores[a.cargo] ?? 0) + 1;
      return {
        cargo: a.cargo,
        rotulo: getBoardPositionOrdinalLabel(a.cargo, contadores[a.cargo]!),
        memberId: irmao.id,
        nome: irmao.nomeCompleto,
        fotoUrl: irmao.fotoUrl ?? null,
      };
    });
}

export function periodo(g: Pick<BoardTerm, 'periodoInicio' | 'periodoFim'>): string {
  const f = new Intl.DateTimeFormat('pt-BR', { month: 'short', year: 'numeric', timeZone: 'UTC' });
  return `${f.format(new Date(g.periodoInicio))} a ${f.format(new Date(g.periodoFim))}`;
}

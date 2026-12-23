import Link from '@/components/link';
import { notFound } from 'next/navigation';
import { hasPermission } from '@vl6/domain';
import { requireSession } from '@/lib/auth/require-session';
import { ArchiveEventAlbum } from '@/modules/archive/components/archive-event-album';
import { loadAlbunsDeNoticias } from '@/modules/archive/lib/albuns-de-noticias';
import type { EventAlbumMediaItem } from '@/modules/archive/lib/load-event-album';
import { MEMORIA_BASE } from '@/modules/archive/lib/memoria-portas';
import { card, formatarData, linkAcao, linkPrimario } from '../../../../etapa2-ui';
import { CabecalhoPorta } from '../../../memoria-ui';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Álbum · Memória da Loja · Portal do Irmão · Verdadeira Luz nº 06',
};

// Álbum de uma Notícia com galeria que ainda não tem álbum de Evento no
// Acervo (23/12/2026). Mostra as fotos da matéria no mesmo visualizador
// dos álbuns de Evento, com link para ler a notícia completa.
export default async function MemoriaAlbumDeNoticiaPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const session = await requireSession();
  if (!hasPermission(session.authContext, 'gallery:read')) notFound();
  const { slug } = await params;
  const albuns = await loadAlbunsDeNoticias(session.authContext.tenantId);
  const album = albuns.find((a) => a.slug === decodeURIComponent(slug));
  if (!album) notFound();

  const midias: EventAlbumMediaItem[] = album.fotos.map((src, i) => ({
    id: `${album.newsId}-${i}`,
    archiveItemId: album.newsId,
    mediaType: 'foto',
    order: i,
    caption: null,
    altText: `${album.titulo}, foto ${i + 1}`,
    isCover: i === 0,
    allowDownload: false,
    autor: null,
    src,
    posterUrl: null,
    originalName: `foto-${i + 1}.jpg`,
    mimeType: 'image/jpeg',
    sizeBytes: 0,
    pessoasIdentificadas: [],
    focalX: null,
    focalY: null,
  }));

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <CabecalhoPorta
        nome={album.titulo}
        descricao={[formatarData(new Date(album.data)), `${album.fotos.length} fotos`]
          .filter(Boolean)
          .join(' · ')}
      >
        <p className="m-0 mt-4 flex flex-wrap gap-2">
          <Link href={`${MEMORIA_BASE}/fotos`} className={linkAcao}>
            Voltar aos álbuns
          </Link>
          <Link href={`/inicio/noticias/${album.slug}`} className={linkPrimario}>
            Ler a notícia
          </Link>
        </p>
      </CabecalhoPorta>
      <section className={card}>
        <ArchiveEventAlbum media={midias} />
      </section>
    </div>
  );
}

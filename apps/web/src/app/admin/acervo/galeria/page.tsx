import Link from 'next/link';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { Button, Card, CardContent, CardHeader, CardTitle, EmptyState } from '@vl6/ui';
import { requirePagePermission } from '@/lib/auth/require-permission';
import { DeleteButton } from '@/components/admin/delete-button';
import { deleteGalleryAlbumAction } from '@/modules/gallery/actions/gallery-actions';

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('pt-BR').format(new Date(date));
}

export default async function GalleryPage() {
  const session = await requirePagePermission('gallery:read');

  const container = createServerContainer();
  const albums = await container.useCases.listGalleryAlbums.execute(session.authContext);
  const canModerate = hasPermission(session.authContext, 'gallery:manage');
  const openReports = canModerate
    ? (await container.useCases.listReportedGalleryMedia.execute(session.authContext)).length
    : 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold">Galeria</h1>
        <div className="flex items-center gap-2">
          {canModerate && (
            <Button asChild variant="outline">
              <Link href="/admin/acervo/galeria/denuncias">
                Denúncias{openReports > 0 ? ` (${openReports})` : ''}
              </Link>
            </Button>
          )}
          <Button asChild>
            <Link href="/admin/acervo/galeria/novo">Novo Álbum</Link>
          </Button>
        </div>
      </div>

      {albums.length === 0 ? (
        <EmptyState
          title="Nenhum álbum cadastrado"
          action={
            <Button asChild size="sm">
              <Link href="/admin/acervo/galeria/novo">Novo Álbum</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {albums.map((album) => (
            <Card key={album.id} className="hover:border-accent transition-colors">
              <Link href={`/admin/acervo/galeria/${album.id}`}>
                <CardHeader>
                  <CardTitle className="text-base">{album.titulo}</CardTitle>
                </CardHeader>
                <CardContent className="text-muted text-sm">
                  {album.categoria} · {formatDate(album.dataEvento)}
                </CardContent>
              </Link>
              <CardContent className="pt-0">
                <DeleteButton
                  action={deleteGalleryAlbumAction.bind(null, album.id)}
                  confirmMessage={`Excluir o álbum "${album.titulo}"? As mídias enviadas deixam de aparecer no Portal.`}
                  variant="destructive"
                />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

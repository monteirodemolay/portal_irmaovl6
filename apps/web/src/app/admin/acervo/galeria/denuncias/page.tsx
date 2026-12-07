import { createServerContainer } from '@vl6/infra';
import { EmptyState } from '@vl6/ui';
import { requirePagePermission } from '@/lib/auth/require-permission';
import { ResolveReportButtons } from '@/modules/gallery/components/resolve-report-buttons';

export default async function GalleryReportsPage() {
  const session = await requirePagePermission('gallery:manage');
  const container = createServerContainer();
  const items = await container.useCases.listReportedGalleryMedia.execute(session.authContext);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Denúncias de fotos</h1>
        <p className="text-muted text-sm">
          A foto denunciada fica fora de circulação até a decisão. Manter devolve a foto, remover a
          exclui do Portal.
        </p>
      </div>
      {items.length === 0 ? (
        <EmptyState title="Nenhuma denúncia aberta" />
      ) : (
        <ul className="flex flex-col gap-4">
          {items.map(({ media, albumTitulo }) => (
            <li
              key={media.id}
              className="border-border bg-surface flex flex-col gap-3 rounded-xl border p-4 sm:flex-row"
            >
              <img
                src={`/api/gallery-media/${media.id}`}
                alt={media.legenda ?? `Foto do álbum ${albumTitulo}`}
                className="h-40 w-40 shrink-0 rounded-lg object-cover"
              />
              <div className="flex flex-1 flex-col gap-2 text-sm">
                <p className="font-semibold">{albumTitulo}</p>
                <ul className="flex flex-col gap-1">
                  {(media.denuncias ?? [])
                    .filter((r) => r.situacao === 'aberta')
                    .map((r) => (
                      <li key={r.id} className="text-muted text-xs">
                        {new Date(r.em).toLocaleString('pt-BR', {
                          dateStyle: 'short',
                          timeStyle: 'short',
                          timeZone: 'America/Sao_Paulo',
                        })}
                        : {r.motivo}
                      </li>
                    ))}
                </ul>
                <ResolveReportButtons mediaId={media.id} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

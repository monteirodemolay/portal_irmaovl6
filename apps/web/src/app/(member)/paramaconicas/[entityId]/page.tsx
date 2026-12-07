import { notFound } from 'next/navigation';
import Link from 'next/link';
import { createServerContainer } from '@vl6/infra';
import { canManageParamasonicEntity } from '@vl6/domain';
import {
  FRATERNAL_AFFILIATION_LABELS,
  IMAGE_AUTHORIZATION_LABELS,
  PARAMASONIC_ENTITY_STATUS_LABELS,
  PARAMASONIC_NUCLEI_BY_KIND,
} from '@vl6/shared';
import { PUBLICATION_STATE_LABEL } from '@/modules/admin/lib/publication-status';
import { isAccessLevelVisible } from '@/modules/archive/lib/access-level-visibility';
import { EntityPhotoStateButtons } from '@/modules/family-legacy/components/entity-photo-state-buttons';
import {
  EntityEventForm,
  EntityEventRemoveButton,
} from '@/modules/family-legacy/components/entity-event-form';
import { ReportMediaForm } from '@/modules/gallery/components/report-media-form';
import { EntityPhotoUploadForm } from '@/modules/family-legacy/components/entity-photo-upload-form';
import { ArrowLeft, Badge } from '@vl6/ui';
import { requirePagePermission } from '@/lib/auth/require-permission';
import { ParamasonicEntityMembersBrowser } from '@/modules/family-legacy/components/paramasonic-entity-members-browser';

const STATUS_BADGE_VARIANT = {
  ativa: 'success',
  em_implantacao: 'warning',
  inativa: 'outline',
} as const;

/**
 * Perfil público de uma entidade paramaçônica — pedido do Administrador:
 * "inserir em algum lugar do Perfil do Irmão, que ele foi membro da
 * Paramaçônica, e o link para o perfil da Paramaçônica (criar uma tela com
 * os dados da Paramaçônica)". Mesmos dados institucionais e integrantes já
 * mostrados na tela de administração (`/admin/pessoas/paramaconicas/[entityId]`),
 * só que somente leitura — visível a qualquer sessão com `paramasonicEntity:read`
 * (todo Irmão), não só à Administração.
 */
export default async function PublicParamasonicEntityPage({
  params,
}: {
  params: Promise<{ entityId: string }>;
}) {
  const session = await requirePagePermission('paramasonicEntity:read');
  const { entityId } = await params;

  const container = createServerContainer();
  const entity = await container.useCases.getParamasonicEntity.execute(
    session.authContext,
    entityId,
  );
  if (!entity) notFound();

  const members = await container.useCases.listParamasonicEntityMembers.execute(
    session.authContext,
    entityId,
  );

  const canManage = canManageParamasonicEntity(session.authContext, entity);
  const nuclei = PARAMASONIC_NUCLEI_BY_KIND[entity.kind] ?? [];
  const now = new Date();
  const upcoming = entity.modules.agenda
    ? await container.repositories.event.listUpcoming(session.authContext.tenantId, now, {
        limit: 200,
      })
    : null;
  const visibility = { authenticated: true, role: session.role };
  const agenda = (upcoming?.items ?? [])
    .filter(
      (ev) =>
        ev.deletedAt === null &&
        ev.agendaContext === 'paramaconica' &&
        ev.paramasonicEntityId === entity.id &&
        isAccessLevelVisible(ev.nivelAcesso, visibility),
    )
    .slice(0, 8);
  const photos = entity.modules.content
    ? await container.useCases.listParamasonicEntityPhotos.execute(session.authContext, entityId)
    : [];

  return (
    <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-6">
      <Link
        href="/paramaconicas"
        className="border-border bg-surface hover:border-primary hover:text-primary flex w-fit items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors"
      >
        <ArrowLeft size={16} />
        Comunidade Paramaçônica
      </Link>

      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          {(entity.crestUrl || entity.logoUrl) && (
            <img
              src={entity.crestUrl ?? entity.logoUrl ?? undefined}
              alt=""
              className="h-16 w-16 shrink-0 rounded-lg object-contain"
            />
          )}
          <div>
            <span className="text-accent text-xs font-semibold uppercase tracking-wide">
              {FRATERNAL_AFFILIATION_LABELS[entity.kind]}
            </span>
            <h1 className="font-display text-2xl font-semibold">{entity.shortName}</h1>
            <p className="text-muted mt-1 text-sm">{entity.name}</p>
            <p className="text-muted mt-1 text-xs">{entity.parentUnitName}</p>
          </div>
        </div>
        <Badge variant={STATUS_BADGE_VARIANT[entity.situacao]}>
          {PARAMASONIC_ENTITY_STATUS_LABELS[entity.situacao]}
        </Badge>
      </div>

      {nuclei.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-lg font-semibold">Núcleos e idades</h2>
          <ul className="grid gap-2 sm:grid-cols-3">
            {nuclei.map((n) => (
              <li key={n.key} className="border-border bg-surface rounded-xl border p-3 text-sm">
                <p className="font-semibold">{n.label}</p>
                <p className="text-muted text-xs">
                  {n.minAge === null
                    ? 'Sem faixa etária'
                    : n.maxAge === null
                      ? `A partir de ${n.minAge} anos`
                      : `De ${n.minAge} a ${n.maxAge} anos`}
                </p>
                {n.note && <p className="text-muted mt-1 text-xs">{n.note}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {entity.modules.agenda && (
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-lg font-semibold">Agenda</h2>
          {agenda.length === 0 ? (
            <p className="text-muted text-sm">Nenhum evento programado no momento.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {agenda.map((ev) => (
                <li key={ev.id} className="border-border bg-surface rounded-xl border p-3 text-sm">
                  <p className="font-semibold">{ev.titulo}</p>
                  <p className="text-muted text-xs">
                    {ev.dataInicio.toLocaleString('pt-BR', {
                      dateStyle: 'long',
                      timeStyle: 'short',
                      timeZone: 'America/Sao_Paulo',
                    })}
                    {ev.local ? `, ${ev.local}` : ''}
                  </p>
                  {canManage && (
                    <div className="mt-2">
                      <EntityEventRemoveButton entityId={entity.id} eventId={ev.id} />
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
          {canManage && <EntityEventForm entityId={entity.id} />}
        </section>
      )}

      {entity.modules.content && (
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-lg font-semibold">Fotos</h2>
          {photos.length === 0 ? (
            <p className="text-muted text-sm">Nenhuma foto publicada ainda.</p>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {photos.map((photo) => (
                <li
                  key={photo.id}
                  className="border-border bg-surface overflow-hidden rounded-xl border"
                >
                  <img
                    src={photo.url}
                    alt={photo.legenda ?? 'Foto da entidade'}
                    className="aspect-square w-full object-cover"
                    loading="lazy"
                  />
                  <div className="flex flex-col gap-1 p-2 text-xs">
                    {photo.legenda && <p>{photo.legenda}</p>}
                    {photo.suspensaPorDenuncia && (
                      <p className="text-muted">Em análise por denúncia.</p>
                    )}
                    <ReportMediaForm
                      revalidate={`/paramaconicas/${entity.id}`}
                      mediaId={photo.id}
                    />
                    {canManage && (
                      <>
                        <p className="text-muted">
                          {PUBLICATION_STATE_LABEL[photo.publicationState ?? 'rascunho']}
                          {photo.publicarNoSite ? ', no site da Loja' : ''}
                          {photo.imageAuthorization
                            ? `. ${IMAGE_AUTHORIZATION_LABELS[photo.imageAuthorization.kind]}`
                            : ''}
                        </p>
                        <EntityPhotoStateButtons
                          entityId={entity.id}
                          mediaId={photo.id}
                          state={photo.publicationState ?? 'rascunho'}
                          publicarNoSite={photo.publicarNoSite ?? false}
                        />
                      </>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {canManage && <EntityPhotoUploadForm entityId={entity.id} />}
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-lg font-semibold">Integrantes</h2>
        <ParamasonicEntityMembersBrowser
          members={members.map((m) => ({
            id: m.id,
            nomeCompleto: m.nomeCompleto,
            memberId: m.memberId,
            cargo: m.cargo,
            categoria: m.categoria,
            situacao: m.situacao,
          }))}
        />
      </section>
    </div>
  );
}

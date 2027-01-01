import Link from '@/components/link';
import { createServerContainer } from '@vl6/infra';
import { hasPermission, type Announcement } from '@vl6/domain';
import { Badge, Button, DataTable, EmptyState, Pagination, type DataTableColumn } from '@vl6/ui';
import { PublicationStatusBadge } from '@/components/admin/publication-status-badge';
import { activeStateOf, publicationStateOf } from '@/modules/admin/lib/publication-status';
import { BulkPublishForm } from '@/components/admin/bulk-publish-form';
import {
  bulkPublishAnnouncementsAction,
  bulkPublishNewsAction,
} from '@/modules/content/actions/bulk-publish-actions';
import { requirePagePermission } from '@/lib/auth/require-permission';
import {
  deleteAnnouncementAction,
  hardDeleteAnnouncementAction,
  toggleAnnouncementPublishedAction,
} from '@/modules/content/actions/content-actions';
import { PublishToggleButton } from '@/components/admin/publish-toggle-button';
import { mostrarFaixaDoSiteAction } from '@/modules/content/actions/top-banner-actions';
import {
  situacaoDaFaixa,
  topBannerFromTexts,
  type TopBanner,
} from '@/modules/content/lib/top-banner';
import { DeleteButton } from '@/components/admin/delete-button';
import { ConcludedTabNav } from '@/components/admin/concluded-tab-nav';

const PRIORITY_VARIANT = { baixa: 'default', media: 'warning', alta: 'destructive' } as const;
const BASE_PATH = '/admin/conteudo/avisos';
const PAGE_SIZE = 20;

/** A lista junta os avisos aos Irmãos e a faixa do topo do Site. */
type Linha =
  | { tipo: 'aviso'; id: string; aviso: Announcement }
  | { tipo: 'faixa'; id: string; faixa: TopBanner };

const dataCurta = (iso: string) => iso.split('-').reverse().join('/');

function periodoDaFaixa(faixa: TopBanner): string {
  return [
    'Faixa do Site',
    faixa.inicio ? `de ${dataCurta(faixa.inicio)}` : null,
    faixa.saida ? `até ${dataCurta(faixa.saida)}` : null,
  ]
    .filter(Boolean)
    .join(' ');
}

export default async function AnnouncementsPage({
  searchParams,
}: {
  searchParams: Promise<{ aba?: string; cursor?: string }>;
}) {
  // Basta uma das três: cada parte da tela confere a sua.
  const session = await requirePagePermission([
    'announcement:read',
    'announcement:update',
    'notification:manage',
  ]);
  const podeLer = hasPermission(session.authContext, 'announcement:read');
  const podeFaixa = hasPermission(session.authContext, 'announcement:update');
  const podeCriar =
    podeFaixa ||
    hasPermission(session.authContext, 'announcement:create') ||
    hasPermission(session.authContext, 'notification:manage');
  const { aba, cursor } = await searchParams;
  const isConcluded = podeLer && aba === 'concluidos';

  const container = createServerContainer();

  if (isConcluded) {
    const page = await container.useCases.listConcludedAnnouncements.execute(session.authContext, {
      cursor,
      limit: PAGE_SIZE,
    });

    const columns: DataTableColumn<Announcement>[] = [
      {
        key: 'titulo',
        header: 'Título',
        cell: (a) => <span className="font-medium">{a.titulo}</span>,
      },
      {
        key: 'status',
        header: 'Status',
        cell: (a) => (a.deletedAt ? 'excluído' : 'vencido'),
      },
      {
        key: 'acoes',
        header: '',
        cell: (a) => (
          <DeleteButton
            action={hardDeleteAnnouncementAction.bind(null, a.id)}
            confirmMessage={`Excluir "${a.titulo}" definitivamente? Não tem como desfazer.`}
            label="Excluir permanentemente"
            variant="destructive"
          />
        ),
      },
    ];

    return (
      <div className="flex flex-col gap-6">
        <h1 className="vl6-titulo-tela">Avisos</h1>
        <ConcludedTabNav basePath={BASE_PATH} aba="concluidos" />
        <DataTable
          columns={columns}
          rows={page.items}
          getRowId={(a) => a.id}
          emptyState={<EmptyState title="Nenhum aviso concluído" />}
        />
        <Pagination
          hasPrevious={Boolean(cursor) && Number(cursor) > 0}
          hasNext={page.hasMore}
          previousHref={`${BASE_PATH}?aba=concluidos&cursor=${Math.max(0, Number(cursor ?? 0) - PAGE_SIZE)}`}
          nextHref={page.nextCursor ? `${BASE_PATH}?aba=concluidos&cursor=${page.nextCursor}` : ''}
        />
      </div>
    );
  }

  const [announcements, settings] = await Promise.all([
    podeLer ? container.useCases.listAllActiveAnnouncements.execute(session.authContext) : [],
    podeFaixa
      ? container.repositories.tenantSettings.findByTenantId(session.authContext.tenantId)
      : null,
  ]);
  const faixa = podeFaixa ? topBannerFromTexts(settings?.textosInstitucionais) : null;
  const linhas: Linha[] = [
    ...(faixa?.texto.trim() ? [{ tipo: 'faixa' as const, id: 'faixa-do-site', faixa }] : []),
    ...announcements.map((aviso) => ({ tipo: 'aviso' as const, id: aviso.id, aviso })),
  ];

  const draftsReady = announcements.filter(
    (a) => !a.publicado && typeof a.notificarIrmaos === 'boolean',
  );
  const colunasDoAviso: DataTableColumn<Announcement>[] = [
    {
      key: 'marcar',
      header: '',
      cell: (a) =>
        !a.publicado && typeof a.notificarIrmaos === 'boolean' ? (
          <input
            type="checkbox"
            name="ids"
            value={a.id}
            form="publicar-avisos"
            className="h-4 w-4"
            aria-label={`Marcar "${a.titulo}" para publicar`}
          />
        ) : null,
    },
    {
      key: 'titulo',
      header: 'Título',
      cell: (a) => <span className="font-medium">{a.titulo}</span>,
    },
    { key: 'para', header: 'Para', cell: () => 'Todos os Irmãos' },
    {
      key: 'prioridade',
      header: 'Prioridade',
      cell: (a) => <Badge variant={PRIORITY_VARIANT[a.prioridade]}>{a.prioridade}</Badge>,
    },
    { key: 'destaque', header: 'Destaque', cell: (a) => (a.destacar ? 'Sim' : '—') },
    {
      key: 'notificarIrmaos',
      header: 'Notificar',
      cell: (a) =>
        typeof a.notificarIrmaos === 'boolean'
          ? a.notificarIrmaos
            ? 'Sim'
            : 'Não'
          : 'Escolha pendente',
    },
    {
      key: 'status',
      header: 'Status',
      cell: (a) => <PublicationStatusBadge state={publicationStateOf(a)} />,
    },
    {
      key: 'acoes',
      header: '',
      cell: (a) => (
        <div className="flex items-center justify-end gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`${BASE_PATH}/${a.id}`}>Editar</Link>
          </Button>
          {!a.publicado && typeof a.notificarIrmaos !== 'boolean' ? (
            <Button asChild variant="accent" size="sm">
              <Link href={`${BASE_PATH}/${a.id}`}>Definir notificação</Link>
            </Button>
          ) : (
            <PublishToggleButton
              published={a.publicado}
              onToggle={toggleAnnouncementPublishedAction.bind(null, a.id)}
            />
          )}
          <DeleteButton
            action={deleteAnnouncementAction.bind(null, a.id)}
            confirmMessage={`Excluir "${a.titulo}"? Fica registrado em Concluídos.`}
          />
        </div>
      ),
    },
  ];

  const situacao = faixa ? situacaoDaFaixa(faixa) : 'rascunho';
  const celulasDaFaixa: Record<string, (f: TopBanner) => React.ReactNode> = {
    titulo: (f) => <span className="font-medium">{f.texto}</span>,
    para: periodoDaFaixa,
    status: () => <PublicationStatusBadge state={situacao} />,
    acoes: () => (
      <div className="flex items-center justify-end gap-2">
        <Button asChild variant="outline" size="sm">
          <Link href={`${BASE_PATH}/novo?para=site`}>Editar</Link>
        </Button>
        {situacao !== 'encerrado' && (
          <PublishToggleButton
            published={situacao === 'publicado'}
            onToggle={mostrarFaixaDoSiteAction}
            labels={{ on: 'Voltar a mostrar', off: 'Retirar agora' }}
          />
        )}
      </div>
    ),
  };
  const columns: DataTableColumn<Linha>[] = colunasDoAviso.map((coluna) => ({
    ...coluna,
    cell: (linha) =>
      linha.tipo === 'aviso'
        ? coluna.cell(linha.aviso)
        : (celulasDaFaixa[coluna.key]?.(linha.faixa) ?? (coluna.header ? '—' : null)),
  }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="vl6-titulo-tela">Avisos</h1>
        {podeCriar && (
          <Button asChild>
            <Link href={`${BASE_PATH}/novo`}>Novo aviso</Link>
          </Button>
        )}
      </div>

      {podeLer && <ConcludedTabNav basePath={BASE_PATH} aba="principal" />}

      <BulkPublishForm
        formId="publicar-avisos"
        action={bulkPublishAnnouncementsAction}
        draftCount={draftsReady.length}
        noun="avisos"
      />

      <DataTable
        columns={columns}
        rows={linhas}
        getRowId={(linha) => linha.id}
        emptyState={<EmptyState title="Nenhum aviso cadastrado" />}
      />
    </div>
  );
}

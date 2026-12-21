import Link from '@/components/link';
import { requirePagePermission } from '@/lib/auth/require-permission';
import {
  loadMostViewedArchiveItemsAction,
  loadStorageUsageByBoardTermAction,
} from '@/modules/archive/actions/metrics-actions';
import { ArchiveMetricsPanel } from '@/modules/archive/components/archive-metrics-panel';
import { AbasMetricas } from '@/modules/metricas/components/pecas';

/**
 * Métricas do Acervo, dentro de Métricas e Auditoria (19/12/2026): itens
 * mais vistos e uso de armazenamento por Gestão. Só Administração. As
 * mudanças no Acervo ficam na Auditoria, filtrada pelo módulo.
 */
export default async function AcervoMetricasPage() {
  await requirePagePermission('tenant:manage');

  const [mostViewed, storageUsage] = await Promise.all([
    loadMostViewedArchiveItemsAction(),
    loadStorageUsageByBoardTermAction(),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Métricas do Acervo</h1>
        <p className="text-muted max-w-lg text-sm">
          Itens mais visualizados e uso de armazenamento por Gestão. O que mudou no Acervo está na{' '}
          <Link
            href="/admin/configuracoes/auditoria?modulo=archiveItems"
            className="font-semibold underline"
          >
            Auditoria
          </Link>
          .
        </p>
      </div>
      <AbasMetricas atual="/admin/acervo/metricas" />
      <ArchiveMetricsPanel mostViewed={mostViewed} storageUsage={storageUsage} />
    </div>
  );
}

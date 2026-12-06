'use server';

import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import {
  pickBulkIds,
  summarizeBulkPublish,
  type BulkPublishOutcome,
  type BulkPublishState,
} from '../lib/bulk-publish';
import { toggleAnnouncementPublishedAction } from './content-actions';
import { toggleNewsPublishedWithArchiveAction } from './news-publish-with-archive-action';

/** Publica um a um com a ação de sempre; a permissão é checada em cada uma. */
async function publishEach(
  ids: string[],
  publishOne: (id: string) => Promise<string | null>,
): Promise<BulkPublishOutcome[]> {
  const outcomes: BulkPublishOutcome[] = [];
  for (const id of ids) {
    try {
      outcomes.push({ id, reason: await publishOne(id) });
    } catch {
      outcomes.push({ id, reason: 'não foi possível concluir, confira a situação na lista' });
    }
  }
  return outcomes;
}

export async function bulkPublishNewsAction(
  _state: BulkPublishState,
  formData: FormData,
): Promise<BulkPublishState> {
  await requireSession();
  const outcomes = await publishEach(pickBulkIds(formData.getAll('ids')), async (id) => {
    await toggleNewsPublishedWithArchiveAction(id, true);
    return null;
  });
  return summarizeBulkPublish(outcomes, { singular: 'notícia', plural: 'notícias' });
}

export async function bulkPublishAnnouncementsAction(
  _state: BulkPublishState,
  formData: FormData,
): Promise<BulkPublishState> {
  const session = await requireSession();
  const container = createServerContainer();
  const outcomes = await publishEach(pickBulkIds(formData.getAll('ids')), async (id) => {
    const current = await container.repositories.announcement.findById(id);
    if (!current || current.tenantId !== session.authContext.tenantId || current.deletedAt)
      return 'aviso não encontrado';
    // A escolha de notificar os Irmãos é obrigatória e pessoal: não se decide em lote.
    if (typeof current.notificarIrmaos !== 'boolean')
      return 'falta definir se notifica os Irmãos (abra o aviso)';
    await toggleAnnouncementPublishedAction(id, true);
    return null;
  });
  return summarizeBulkPublish(outcomes, { singular: 'aviso', plural: 'avisos' });
}

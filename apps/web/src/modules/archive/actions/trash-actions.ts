'use server';

import { revalidatePath } from 'next/cache';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';

const TRASH_PATH = '/admin/lixeira';

export interface TrashActionState {
  ok: boolean;
  error: string | null;
}

export async function restoreArchiveItemFromTrashAction(
  archiveItemId: string,
): Promise<TrashActionState> {
  const session = await requireSession();
  const container = createServerContainer();
  const result = await container.useCases.restoreArchiveItem.execute(
    session.authContext,
    archiveItemId,
  );
  if (!result.ok) return { ok: false, error: result.error.message };

  revalidatePath(TRASH_PATH);
  return { ok: true, error: null };
}

export async function restoreArchiveMediaFromTrashAction(
  archiveMediaId: string,
): Promise<TrashActionState> {
  const session = await requireSession();
  const container = createServerContainer();
  const result = await container.useCases.restoreArchiveMedia.execute(
    session.authContext,
    archiveMediaId,
  );
  if (!result.ok) return { ok: false, error: result.error.message };

  revalidatePath(TRASH_PATH);
  return { ok: true, error: null };
}

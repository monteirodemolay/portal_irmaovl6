'use server';

import { revalidatePath } from 'next/cache';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';

export interface GalleryReportState {
  error: string | null;
  done?: boolean;
}

/** Qualquer membro logado denuncia uma foto. A foto sai de circulação até a Administração decidir. */
export async function reportGalleryMediaAction(
  mediaId: string,
  revalidate: string,
  _prev: GalleryReportState,
  formData: FormData,
): Promise<GalleryReportState> {
  const session = await requireSession();
  const container = createServerContainer();
  const result = await container.useCases.reportGalleryMedia.execute(session.authContext, {
    mediaId: String(formData.get('mediaId') ?? mediaId),
    motivo: String(formData.get('motivo') ?? ''),
  });
  if (!result.ok) return { error: result.error.message };
  revalidatePath(revalidate);
  return { error: null, done: true };
}

export async function resolveGalleryMediaReportAction(
  mediaId: string,
  decisao: 'manter' | 'remover',
): Promise<GalleryReportState> {
  const session = await requireSession();
  const container = createServerContainer();
  const result = await container.useCases.resolveGalleryMediaReport.execute(session.authContext, {
    mediaId,
    decisao,
  });
  if (!result.ok) return { error: result.error.message };
  revalidatePath('/admin/acervo/galeria/denuncias');
  return { error: null, done: true };
}

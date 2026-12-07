'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import * as Sentry from '@sentry/nextjs';
import {
  IMAGE_AUTHORIZATION_KINDS,
  errorToLogContext,
  logger,
  type ImageAuthorizationKind,
} from '@vl6/shared';
import { createServerContainer, VercelBlobStorageAdapter } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';

export interface ParamasonicEntityPhotoState {
  error: string | null;
}

const MAX_BYTES = 8 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '-').slice(-150) || 'foto';
}

/**
 * Gestor da entidade envia uma foto. A declaração de autorização de imagem é
 * obrigatória (inclusive no rascunho) e a validação de quem pode enviar fica no
 * caso de uso; aqui só se valida o arquivo.
 */
export async function addParamasonicEntityPhotoAction(
  entityId: string,
  _prev: ParamasonicEntityPhotoState,
  formData: FormData,
): Promise<ParamasonicEntityPhotoState> {
  const session = await requireSession();

  const file = formData.get('file');
  if (!(file instanceof File) || file.size === 0) return { error: 'Selecione uma foto.' };
  if (!ALLOWED_TYPES.includes(file.type)) return { error: 'Envie uma imagem JPEG, PNG ou WebP.' };
  if (file.size > MAX_BYTES) return { error: 'A foto deve ter no máximo 8 MB.' };

  const rawKind = String(formData.get('authorizationKind') ?? '');
  const authorizationKind = IMAGE_AUTHORIZATION_KINDS.includes(rawKind as ImageAuthorizationKind)
    ? (rawKind as ImageAuthorizationKind)
    : null;
  // Só a foto que vai ao site público exige a declaração. Antes do upload, para nada órfão ir ao storage.
  const paraSite =
    formData.get('publicarNoSite') === 'on' && formData.get('situacao') === 'publicado';
  if (paraSite && !authorizationKind) {
    return { error: 'Para exibir a foto no site público, declare a autorização de imagem.' };
  }

  const storage = new VercelBlobStorageAdapter();
  const path = `tenants/${session.authContext.tenantId}/paramaconicas/${entityId}/${randomUUID()}-${sanitizeFileName(file.name)}`;
  let upload;
  try {
    upload = await storage.upload({
      path,
      buffer: Buffer.from(await file.arrayBuffer()),
      contentType: file.type,
    });
  } catch (error) {
    logger.error('Falha ao enviar foto da entidade ao storage', {
      route: 'addParamasonicEntityPhotoAction',
      ...errorToLogContext(error),
    });
    Sentry.captureException(error, { tags: { route: 'addParamasonicEntityPhotoAction' } });
    return { error: 'Não foi possível enviar a foto. Tente novamente em instantes.' };
  }

  const container = createServerContainer();
  const result = await container.useCases.addParamasonicEntityPhoto.execute(session.authContext, {
    entityId,
    url: upload.url,
    legenda: (formData.get('legenda') as string) || null,
    authorizationKind,
    authorizationNote: (formData.get('authorizationNote') as string) || null,
    publicar: formData.get('situacao') === 'publicado',
    publicarNoSite: formData.get('publicarNoSite') === 'on',
  });
  if (!result.ok) {
    try {
      await storage.delete(path);
    } catch (error) {
      logger.error('Falha ao reverter upload órfão da foto da entidade', {
        route: 'addParamasonicEntityPhotoAction',
        path,
        ...errorToLogContext(error),
      });
    }
    return { error: result.error.message };
  }

  revalidatePath(`/paramaconicas/${entityId}`);
  return { error: null };
}

export async function setParamasonicEntityPhotoStateAction(
  entityId: string,
  mediaId: string,
  state: 'rascunho' | 'publicado' | 'encerrado',
  publicarNoSite: boolean,
): Promise<ParamasonicEntityPhotoState> {
  const session = await requireSession();
  const container = createServerContainer();
  const result = await container.useCases.setParamasonicEntityPhotoState.execute(
    session.authContext,
    { entityId, mediaId, state, publicarNoSite },
  );
  if (!result.ok) return { error: result.error.message };
  revalidatePath(`/paramaconicas/${entityId}`);
  return { error: null };
}

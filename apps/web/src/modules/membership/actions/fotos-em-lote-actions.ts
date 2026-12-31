'use server';

import { revalidatePath } from 'next/cache';
import * as Sentry from '@sentry/nextjs';
import { requirePermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { errorToLogContext, logger } from '@vl6/shared';
import { requireSession } from '@/lib/auth/require-session';
import {
  apagarFotoPerfilAnterior,
  uploadMemberPhoto,
  validatePhotoFile,
} from '@/lib/membership/member-photo-upload';
import { invalidarSitePublico } from '@/lib/public-site/invalidar-site-publico';

/**
 * Grava só a foto do perfil, sem tocar nem validar o resto da ficha: um
 * cadastro antigo com campo faltando também recebe a foto. O enquadramento
 * salvo era da foto anterior, então volta ao padrão. A alteração fica na
 * auditoria do cadastro, como toda gravação do repositório.
 */
export async function gravarFotoDoPerfilAction(
  memberId: string,
  formData: FormData,
): Promise<{ error: string | null }> {
  const session = await requireSession();
  const { authContext } = session;
  requirePermission(authContext, 'member:update');
  const container = createServerContainer();

  const irmao = await container.repositories.member.findById(memberId);
  if (!irmao || irmao.tenantId !== authContext.tenantId || irmao.deletedAt) {
    return { error: 'Irmão não encontrado.' };
  }
  const foto = formData.get('foto');
  if (!(foto instanceof File) || foto.size === 0) return { error: 'Foto não recebida.' };
  const invalida = validatePhotoFile(foto);
  if (invalida) return { error: invalida };

  try {
    const fotoUrl = await uploadMemberPhoto(
      foto,
      authContext.tenantId,
      irmao.id,
      irmao.nomeCompleto,
    );
    await container.repositories.member.update({
      ...irmao,
      fotoUrl,
      fotoAjuste: null,
      updatedAt: new Date(),
      updatedBy: authContext.uid,
    });
    await apagarFotoPerfilAnterior(irmao.fotoUrl, fotoUrl, {
      memberId: irmao.id,
      nomeIrmao: irmao.nomeCompleto,
    });
  } catch (error) {
    logger.error('Falha ao gravar foto do perfil em lote', {
      route: 'gravarFotoDoPerfilAction',
      memberId,
      ...errorToLogContext(error),
    });
    Sentry.captureException(error, { tags: { route: 'gravarFotoDoPerfilAction' } });
    return { error: 'Não foi possível gravar a foto. Tente de novo em instantes.' };
  }

  invalidarSitePublico('gestoes', 'biografias');
  revalidatePath('/admin/novo/teste-irmao', 'layout');
  return { error: null };
}

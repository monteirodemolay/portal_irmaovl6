'use server';

import { revalidatePath } from 'next/cache';
import { createServerContainer } from '@vl6/infra';
import { logger } from '@vl6/shared';
import { requireSession } from '@/lib/auth/require-session';
import { invalidarAcervoDoPortal } from '@/lib/public-site/invalidar-site-publico';

export interface MinhaContribuicaoState {
  error: string | null;
  ok: boolean;
}

const CAMINHO = '/admin/novo/teste-irmao/contribuir';

/**
 * Carrega a contribuição só se ela for do Irmão logado. Sem moderação
 * (decisão de Luís, 19/12/2026), quem enviou pode corrigir a legenda ou
 * apagar o que mandou; ninguém mexe na contribuição de outro Irmão por aqui.
 */
async function minhaContribuicao(contribuicaoId: string) {
  const session = await requireSession();
  const c = createServerContainer();
  const tenantId = session.authContext.tenantId;
  const member =
    (await c.repositories.member.findByUserId(tenantId, session.user.id).catch(() => null)) ??
    (await c.repositories.member.findByUserId(tenantId, session.authContext.uid).catch(() => null));
  const contribuicao = await c.repositories.archiveContribution.findById(contribuicaoId);
  if (
    !member ||
    !contribuicao ||
    contribuicao.tenantId !== tenantId ||
    contribuicao.memberId !== member.id ||
    contribuicao.deletedAt
  ) {
    return null;
  }
  return { session, c, contribuicao };
}

export async function editarLegendaContribuicaoAction(
  contribuicaoId: string,
  _prev: MinhaContribuicaoState,
  formData: FormData,
): Promise<MinhaContribuicaoState> {
  const alvo = await minhaContribuicao(contribuicaoId);
  if (!alvo) return { ok: false, error: 'Esta contribuição não é sua ou já foi apagada.' };
  const { session, c, contribuicao } = alvo;
  const legenda = String(formData.get('legenda') ?? '')
    .trim()
    .slice(0, 4000);
  const agora = new Date();

  await c.repositories.archiveContribution.update({
    ...contribuicao,
    descricao: legenda || contribuicao.descricao,
    updatedAt: agora,
    updatedBy: session.authContext.uid,
  });
  if (contribuicao.archiveMediaId) {
    const media = await c.repositories.archiveMedia.findById(contribuicao.archiveMediaId);
    if (media && !media.deletedAt) {
      await c.repositories.archiveMedia.update({
        ...media,
        caption: legenda || null,
        updatedAt: agora,
        updatedBy: session.authContext.uid,
      });
    }
  }
  invalidarAcervoDoPortal();
  revalidatePath(CAMINHO);
  if (contribuicao.eventId) revalidatePath(`/acervo/eventos/${contribuicao.eventId}`);
  return { ok: true, error: null };
}

export async function apagarContribuicaoAction(contribuicaoId: string): Promise<void> {
  const alvo = await minhaContribuicao(contribuicaoId);
  if (!alvo) throw new Error('Esta contribuição não é sua ou já foi apagada.');
  const { session, c, contribuicao } = alvo;
  const agora = new Date();

  if (contribuicao.archiveMediaId) {
    try {
      await c.repositories.archiveMedia.softDelete(
        contribuicao.archiveMediaId,
        agora,
        session.authContext.uid,
      );
    } catch (error) {
      logger.error('Falha ao tirar do álbum a foto apagada pelo autor', {
        route: 'apagarContribuicaoAction',
        contributionId: contribuicao.id,
      });
      throw error;
    }
  }
  await c.repositories.archiveContribution.update({
    ...contribuicao,
    deletedAt: agora,
    updatedAt: agora,
    updatedBy: session.authContext.uid,
  });
  invalidarAcervoDoPortal();
  revalidatePath(CAMINHO);
  if (contribuicao.eventId) revalidatePath(`/acervo/eventos/${contribuicao.eventId}`);
}

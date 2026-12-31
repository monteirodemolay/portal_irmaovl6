'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { requirePermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import {
  DEFAULT_TOP_BANNER,
  TOP_BANNER_CACHE_TAG,
  topBannerFromTexts,
  type TopBanner,
} from '@/modules/content/lib/top-banner';

export interface TopBannerActionState {
  error: string | null;
  success: string | null;
}

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function validDate(value: string): boolean {
  if (!value) return true;
  if (!DATE_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00-03:00`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

async function saveTopBanner(banner: TopBanner): Promise<void> {
  const session = await requireSession();
  requirePermission(session.authContext, 'announcement:update');
  const container = createServerContainer();
  const tenantId = session.authContext.tenantId;
  const current = await container.repositories.tenantSettings.findByTenantId(tenantId);
  const now = new Date();
  const previous = topBannerFromTexts(current?.textosInstitucionais);
  let history: unknown[] = [];
  try {
    const parsed = JSON.parse(current?.textosInstitucionais?.avisoTopoHistorico ?? '[]');
    if (Array.isArray(parsed)) history = parsed;
  } catch {
    history = [];
  }
  history = [
    { ...previous, registradoEm: now.toISOString(), registradoPor: session.authContext.uid },
    ...history,
  ].slice(0, 20);

  const textosInstitucionais = {
    ...(current?.textosInstitucionais ?? {}),
    avisoTopoTexto: banner.texto,
    avisoTopoInicio: banner.inicio,
    avisoTopoSaida: banner.saida,
    avisoTopoAtivo: String(banner.ativo),
    avisoTopoHistorico: JSON.stringify(history),
  };

  if (current) {
    await container.repositories.tenantSettings.update({
      ...current,
      textosInstitucionais,
      updatedAt: now,
      updatedBy: session.authContext.uid,
    });
  } else {
    await container.repositories.tenantSettings.create({
      id: `tenant-settings-${tenantId}`,
      tenantId,
      idiomaPadrao: 'pt-BR',
      textosInstitucionais,
      itensMenu: [],
      rodape: { textoDireitosAutorais: '', links: [] },
      integracoesHabilitadas: [],
      citacaoRotacao: { modo: 'diaria', intervaloMinutos: null },
      createdAt: now,
      updatedAt: now,
      createdBy: session.authContext.uid,
      updatedBy: session.authContext.uid,
      deletedAt: null,
      status: 'active',
      ativo: true,
    });
  }

  revalidateTag(TOP_BANNER_CACHE_TAG);
  revalidatePath('/inicio', 'layout');
  revalidatePath('/admin/conteudo/aviso-topo');
}

export async function saveTopBannerAction(
  _state: TopBannerActionState,
  formData: FormData,
): Promise<TopBannerActionState> {
  const banner: TopBanner = {
    texto: String(formData.get('texto') ?? '')
      .trim()
      .slice(0, 240),
    inicio: String(formData.get('inicio') ?? '').trim(),
    saida: String(formData.get('saida') ?? '').trim(),
    ativo: formData.get('ativo') === 'true',
  };
  if (!banner.texto) return { error: 'Escreva o texto do aviso.', success: null };
  if (!validDate(banner.inicio) || !validDate(banner.saida)) {
    return { error: 'Confira as datas do aviso.', success: null };
  }
  if (banner.inicio && banner.saida && banner.saida <= banner.inicio) {
    return { error: 'A data de saída deve ser depois da data de início.', success: null };
  }
  try {
    await saveTopBanner(banner);
    return { error: null, success: 'Aviso do topo salvo.' };
  } catch {
    return { error: 'Não foi possível salvar. Tente novamente.', success: null };
  }
}

export async function toggleTopBannerAction(
  _state: TopBannerActionState,
  formData: FormData,
): Promise<TopBannerActionState> {
  const ativo = formData.get('ativo') === 'true';
  try {
    const session = await requireSession();
    const container = createServerContainer();
    const settings = await container.repositories.tenantSettings.findByTenantId(
      session.authContext.tenantId,
    );
    const current = settings
      ? topBannerFromTexts(settings.textosInstitucionais)
      : DEFAULT_TOP_BANNER;
    await saveTopBanner({ ...current, ativo });
    return {
      error: null,
      success: ativo ? 'Aviso do topo voltou a aparecer.' : 'Aviso do topo retirado.',
    };
  } catch {
    return { error: 'Não foi possível concluir. Tente novamente.', success: null };
  }
}

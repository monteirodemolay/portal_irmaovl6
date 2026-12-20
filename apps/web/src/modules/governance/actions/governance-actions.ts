'use server';

import { invalidarSitePublico } from '@/lib/public-site/invalidar-site-publico';
import { revalidatePath, revalidateTag } from 'next/cache';
import { TAG_GESTAO_VIGENTE } from '@/lib/auth/perfis-efetivos';
import { redirect } from 'next/navigation';
import type {
  BackfillArchiveBoardTermLinksResult,
  NormalizeBoardTermNamesResult,
} from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { CUSTOM_CARGO_VALUE } from '../lib/cargo-constants';

export interface GovernanceActionState {
  error: string | null;
}

export interface NormalizeBoardTermNamesState {
  error: string | null;
  result: NormalizeBoardTermNamesResult | null;
}

export interface BackfillArchiveBoardTermLinksState {
  error: string | null;
  result: BackfillArchiveBoardTermLinksResult | null;
}

export async function createBoardTermAction(
  _prevState: GovernanceActionState,
  formData: FormData,
): Promise<GovernanceActionState> {
  const session = await requireSession();

  const nome = String(formData.get('nome') ?? '');
  const periodoInicio = new Date(String(formData.get('periodoInicio')));
  const periodoFim = new Date(String(formData.get('periodoFim')));
  const permitirSobreposicao = formData.get('permitirSobreposicao') === 'on';
  if (!nome || Number.isNaN(periodoInicio.getTime()) || Number.isNaN(periodoFim.getTime())) {
    return { error: 'Preencha nome e as duas datas do período.' };
  }

  const container = createServerContainer();
  const result = await container.useCases.createBoardTerm.execute(session.authContext, {
    nome,
    periodoInicio,
    periodoFim,
    permitirSobreposicao,
  });
  if (!result.ok) {
    return { error: result.error.message };
  }

  revalidatePath('/admin/pessoas/gestoes');
  revalidateTag(TAG_GESTAO_VIGENTE);
  invalidarSitePublico('gestoes');
  redirect(`/admin/pessoas/gestoes/${result.value.id}`);
}

export async function updateBoardTermAction(
  termId: string,
  _prevState: GovernanceActionState,
  formData: FormData,
): Promise<GovernanceActionState> {
  const session = await requireSession();

  const nome = String(formData.get('nome') ?? '');
  const periodoInicio = new Date(String(formData.get('periodoInicio')));
  const periodoFim = new Date(String(formData.get('periodoFim')));
  const permitirSobreposicao = formData.get('permitirSobreposicao') === 'on';
  if (!nome || Number.isNaN(periodoInicio.getTime()) || Number.isNaN(periodoFim.getTime())) {
    return { error: 'Preencha nome e as duas datas do período.' };
  }

  const container = createServerContainer();
  const result = await container.useCases.updateBoardTerm.execute(session.authContext, termId, {
    nome,
    periodoInicio,
    periodoFim,
    permitirSobreposicao,
  });
  if (!result.ok) {
    return { error: result.error.message };
  }

  revalidatePath(`/admin/pessoas/gestoes/${termId}`);
  revalidatePath('/admin/pessoas/gestoes');
  revalidateTag(TAG_GESTAO_VIGENTE);
  invalidarSitePublico('gestoes');
  return { error: null };
}

export async function assignBoardPositionAction(
  gestaoId: string,
  _prevState: GovernanceActionState,
  formData: FormData,
): Promise<GovernanceActionState> {
  const session = await requireSession();

  const cargoSelecionado = String(formData.get('cargo') ?? '').trim();
  const cargoPersonalizado = String(formData.get('cargoPersonalizado') ?? '').trim();
  const cargo = cargoSelecionado === CUSTOM_CARGO_VALUE ? cargoPersonalizado : cargoSelecionado;
  const memberId = String(formData.get('memberId'));
  const ordem = Number(formData.get('ordem') ?? 1);
  if (!cargo || !memberId) {
    return { error: 'Selecione o cargo e o Irmão.' };
  }

  const container = createServerContainer();
  const result = await container.useCases.assignBoardPosition.execute(session.authContext, {
    gestaoId,
    cargo,
    memberId,
    ordem,
  });
  if (!result.ok) {
    return { error: result.error.message };
  }

  revalidatePath(`/admin/pessoas/gestoes/${gestaoId}`);
  revalidateTag(TAG_GESTAO_VIGENTE);
  invalidarSitePublico('gestoes');
  return { error: null };
}

/**
 * Tira um Irmão de um cargo sem colocar outro no lugar — complementa
 * `assignBoardPositionAction` (que só troca quem ocupa um cargo de
 * ocorrência única) pros casos em que não há substituto ainda, ou pra
 * remover uma ocorrência extra de Diácono/Experto.
 */
export async function removeBoardPositionAction(
  gestaoId: string,
  assignmentId: string,
): Promise<void> {
  const session = await requireSession();

  const container = createServerContainer();
  const result = await container.useCases.removeBoardPosition.execute(session.authContext, {
    assignmentId,
  });
  if (!result.ok) {
    throw new Error(result.error.message);
  }

  revalidatePath(`/admin/pessoas/gestoes/${gestaoId}`);
  revalidateTag(TAG_GESTAO_VIGENTE);
  invalidarSitePublico('gestoes');
}

/**
 * Corrige o NOME de um cargo já atribuído (ex.: erro de digitação num
 * cargo extra digitado à mão) sem mexer em quem ocupa nem em quando
 * ocupou — diferente de `assignBoardPositionAction` (troca o titular).
 */
export async function renameBoardPositionCargoAction(
  gestaoId: string,
  _prevState: GovernanceActionState,
  formData: FormData,
): Promise<GovernanceActionState> {
  const session = await requireSession();

  const assignmentId = String(formData.get('assignmentId') ?? '');
  const novoCargo = String(formData.get('novoCargo') ?? '');
  if (!assignmentId || !novoCargo.trim()) {
    return { error: 'Informe o novo nome do cargo.' };
  }

  const container = createServerContainer();
  const result = await container.useCases.renameBoardPositionCargo.execute(session.authContext, {
    assignmentId,
    novoCargo,
  });
  if (!result.ok) {
    return { error: result.error.message };
  }

  revalidatePath(`/admin/pessoas/gestoes/${gestaoId}`);
  revalidateTag(TAG_GESTAO_VIGENTE);
  invalidarSitePublico('gestoes');
  return { error: null };
}

export async function createCommitteeAction(
  gestaoId: string,
  _prevState: GovernanceActionState,
  formData: FormData,
): Promise<GovernanceActionState> {
  const session = await requireSession();

  const nome = String(formData.get('nome') ?? '');
  const descricao = String(formData.get('descricao') ?? '') || null;
  const membrosIds = formData.getAll('membrosIds').map(String);
  if (!nome) {
    return { error: 'Informe o nome da comissão.' };
  }

  const container = createServerContainer();
  const result = await container.useCases.createCommittee.execute(session.authContext, {
    gestaoId,
    nome,
    descricao,
    membrosIds,
  });
  if (!result.ok) {
    return { error: result.error.message };
  }

  revalidatePath(`/admin/pessoas/gestoes/${gestaoId}`);
  revalidateTag(TAG_GESTAO_VIGENTE);
  invalidarSitePublico('gestoes');
  return { error: null };
}

export async function updateCommitteeAction(
  committeeId: string,
  gestaoId: string,
  _prevState: GovernanceActionState,
  formData: FormData,
): Promise<GovernanceActionState> {
  const session = await requireSession();

  const nome = String(formData.get('nome') ?? '');
  const descricao = String(formData.get('descricao') ?? '') || null;
  const membrosIds = formData.getAll('membrosIds').map(String);
  if (!nome) {
    return { error: 'Informe o nome da comissão.' };
  }

  const container = createServerContainer();
  const result = await container.useCases.updateCommittee.execute(
    session.authContext,
    committeeId,
    {
      nome,
      descricao,
      membrosIds,
    },
  );
  if (!result.ok) {
    return { error: result.error.message };
  }

  revalidatePath(`/admin/pessoas/gestoes/${gestaoId}`);
  revalidateTag(TAG_GESTAO_VIGENTE);
  invalidarSitePublico('gestoes');
  return { error: null };
}

export interface UnirCargosRepetidosState {
  error: string | null;
  resultado: { removidos: number; unidos: number } | null;
}

/**
 * Une no banco os registros repetidos do mesmo cargo na mesma Gestão
 * (aprovação de Luís em 20/12/2026). Cada exclusão e cada ajuste fica na
 * Auditoria com o valor anterior.
 */
export async function unirCargosRepetidosAction(
  _prevState: UnirCargosRepetidosState,
  _formData: FormData,
): Promise<UnirCargosRepetidosState> {
  const session = await requireSession();
  const container = createServerContainer();
  try {
    const result = await container.useCases.dedupeMemberPositionHistory.execute(
      session.authContext,
    );
    if (!result.ok) return { error: result.error.message, resultado: null };
    revalidatePath('/admin/pessoas/gestoes/cargos-repetidos');
    revalidatePath('/admin/novo/teste-irmao', 'layout');
    return {
      error: null,
      resultado: {
        removidos: result.value.registrosRemovidos,
        unidos: result.value.gruposMesclados + result.value.gruposDuplicados,
      },
    };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : 'Não foi possível unir os registros.',
      resultado: null,
    };
  }
}

'use server';

import { revalidatePath } from 'next/cache';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';

export interface ParamasonicEntityEventState {
  error: string | null;
}

/** Os campos de data e hora vêm no horário de Brasília (UTC-3, sem horário de verão). */
function parseBrasiliaDateTime(value: FormDataEntryValue | null): Date | null {
  const text = String(value ?? '').trim();
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(text)) return null;
  const date = new Date(`${text}:00-03:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Gestor da entidade cria um evento na agenda da entidade. A permissão é verificada no caso de uso. */
export async function createParamasonicEntityEventAction(
  entityId: string,
  _prev: ParamasonicEntityEventState,
  formData: FormData,
): Promise<ParamasonicEntityEventState> {
  const session = await requireSession();
  const dataInicio = parseBrasiliaDateTime(formData.get('dataInicio'));
  if (!dataInicio) return { error: 'Informe a data e a hora de início.' };
  const fim = String(formData.get('dataFim') ?? '').trim();
  const dataFim = fim ? parseBrasiliaDateTime(fim) : null;
  if (fim && !dataFim) return { error: 'Data final inválida.' };

  const container = createServerContainer();
  const result = await container.useCases.createParamasonicEntityEvent.execute(
    session.authContext,
    {
      entityId,
      tipo: String(formData.get('tipo') ?? 'evento') as 'evento',
      titulo: String(formData.get('titulo') ?? ''),
      descricao: (formData.get('descricao') as string) || null,
      local: String(formData.get('local') ?? ''),
      dataInicio,
      dataFim,
      nivelAcesso: String(formData.get('nivelAcesso') ?? 'irmaos') as 'irmaos',
      exigeConfirmacaoPresenca: formData.get('exigeConfirmacaoPresenca') === 'on',
    },
  );
  if (!result.ok) return { error: result.error.message };
  revalidatePath(`/paramaconicas/${entityId}`);
  return { error: null };
}

export async function removeParamasonicEntityEventAction(
  entityId: string,
  eventId: string,
): Promise<ParamasonicEntityEventState> {
  const session = await requireSession();
  const container = createServerContainer();
  const result = await container.useCases.removeParamasonicEntityEvent.execute(
    session.authContext,
    { entityId, eventId },
  );
  if (!result.ok) return { error: result.error.message };
  revalidatePath(`/paramaconicas/${entityId}`);
  return { error: null };
}

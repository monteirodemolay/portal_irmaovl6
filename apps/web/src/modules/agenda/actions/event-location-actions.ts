'use server';

import { revalidatePath } from 'next/cache';
import { createServerContainer } from '@vl6/infra';
import { eventLocationKey } from '@vl6/shared';
import { requireSession } from '@/lib/auth/require-session';

export interface EventLocationOption {
  id: string;
  nome: string;
  endereco: string | null;
  padrao: boolean;
}

export interface EventLocationActionState {
  error: string | null;
  success?: string;
  location?: EventLocationOption;
}

function text(value: FormDataEntryValue | null): string {
  return typeof value === 'string' ? value : '';
}

function revalidateLocations() {
  revalidatePath('/admin/conteudo/agenda/locais');
  revalidatePath('/admin/publicacoes', 'layout');
  revalidatePath('/admin/novo/publicar', 'layout');
  revalidatePath('/agenda', 'layout');
}

/** "Novo local", na janela do cadastro do evento e na tela Locais dos eventos. */
export async function createEventLocationAction(
  _: EventLocationActionState,
  formData: FormData,
): Promise<EventLocationActionState> {
  const session = await requireSession();
  const c = createServerContainer();
  try {
    const result = await c.useCases.createEventLocation.execute(session.authContext, {
      nome: text(formData.get('nome')),
      endereco: text(formData.get('endereco')) || null,
    });
    if (!result.ok) return { error: result.error.message };
    revalidateLocations();
    const { id, nome, endereco, padrao } = result.value;
    return { error: null, success: 'Local cadastrado.', location: { id, nome, endereco, padrao } };
  } catch {
    return { error: 'Você não tem permissão para cadastrar locais.' };
  }
}

/** Corrige nome ou endereço; o nome novo vale também nos eventos que usam o local. */
export async function updateEventLocationAction(
  _: EventLocationActionState,
  formData: FormData,
): Promise<EventLocationActionState> {
  const session = await requireSession();
  const c = createServerContainer();
  try {
    const result = await c.useCases.updateEventLocation.execute(session.authContext, {
      id: text(formData.get('id')),
      nome: text(formData.get('nome')),
      endereco: text(formData.get('endereco')) || null,
    });
    if (!result.ok) return { error: result.error.message };
    revalidateLocations();
    const n = result.value.eventosAtualizados;
    const { id, nome, endereco, padrao } = result.value.location;
    const eventos = n === 1 ? '1 evento passou' : `${n} eventos passaram`;
    return {
      error: null,
      success: result.value.juntadoA
        ? `Local juntado a “${result.value.juntadoA}”. ${eventos} a mostrar esse nome.`
        : n > 0
          ? `Local salvo. ${eventos} a mostrar o nome novo.`
          : 'Local salvo.',
      location: { id, nome, endereco, padrao },
    };
  } catch {
    return { error: 'Você não tem permissão para alterar locais.' };
  }
}

/** Arquiva (tira da lista) ou devolve à lista. */
export async function archiveEventLocationAction(formData: FormData): Promise<void> {
  const session = await requireSession();
  const c = createServerContainer();
  await c.useCases.archiveEventLocation.execute(session.authContext, {
    id: text(formData.get('id')),
    arquivar: formData.get('arquivar') === 'sim',
  });
  revalidateLocations();
}

/** Endereço cadastrado para o local do evento, para o link Abrir no mapa. */
export async function getEventLocationAddressAction(local: string): Promise<string | null> {
  if (!local?.trim()) return null;
  const session = await requireSession();
  const c = createServerContainer();
  try {
    const locations = await c.useCases.listEventLocations.execute(session.authContext, {
      incluirArquivados: true,
    });
    const key = eventLocationKey(local);
    return locations.find((l) => eventLocationKey(l.nome) === key)?.endereco ?? null;
  } catch {
    return null;
  }
}

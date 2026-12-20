'use client';

import { useActionState, useEffect, useId, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { eventLocationMapUrl } from '@vl6/shared';
import { gestaoUi as ui } from '@/modules/admin/components/gestao-ui';
import {
  archiveEventLocationAction,
  createEventLocationAction,
  updateEventLocationAction,
  type EventLocationActionState,
  type EventLocationOption,
} from '../actions/event-location-actions';

function Salvar({ texto, enviando }: { texto: string; enviando: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={ui.primario}>
      {pending ? enviando : texto}
    </button>
  );
}

function Campos({ location }: { location?: EventLocationOption }) {
  const id = useId();
  return (
    <div className="grid min-w-0 gap-3 sm:grid-cols-2">
      <label htmlFor={`${id}-nome`} className="grid min-w-0 gap-1 text-sm font-bold text-[#0b1f3a]">
        Nome do local
        <input
          id={`${id}-nome`}
          name="nome"
          required
          maxLength={200}
          defaultValue={location?.nome ?? ''}
          className={ui.campo}
        />
      </label>
      <label
        htmlFor={`${id}-endereco`}
        className="grid min-w-0 gap-1 text-sm font-bold text-[#0b1f3a]"
      >
        Endereço (opcional)
        <input
          id={`${id}-endereco`}
          name="endereco"
          maxLength={300}
          defaultValue={location?.endereco ?? ''}
          placeholder="Rua, número, bairro, cidade"
          className={ui.campo}
        />
      </label>
    </div>
  );
}

export function NewEventLocationForm() {
  const [state, action] = useActionState<EventLocationActionState, FormData>(
    createEventLocationAction,
    { error: null },
  );
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.location) formRef.current?.reset();
  }, [state]);
  return (
    <form ref={formRef} action={action} className="grid gap-3">
      <Campos />
      <div className="flex flex-wrap items-center gap-3">
        <Salvar texto="Incluir na lista" enviando="Incluindo…" />
        {state.error && <p className="text-sm text-red-700">{state.error}</p>}
        {state.success && <p className="text-sm text-emerald-800">{state.success}</p>}
      </div>
    </form>
  );
}

export function EventLocationRow({
  location,
  canUpdate,
  archived = false,
}: {
  location: EventLocationOption;
  canUpdate: boolean;
  archived?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [state, action] = useActionState<EventLocationActionState, FormData>(
    updateEventLocationAction,
    { error: null },
  );
  useEffect(() => {
    if (state.location) setEditing(false);
  }, [state]);

  return (
    <li className="rounded-2xl border border-[#e7dfca] bg-white p-4">
      {editing ? (
        <form action={action} className="grid gap-3">
          <input type="hidden" name="id" value={location.id} />
          <Campos location={location} />
          <p className="text-xs text-[#43536b]">
            Se mudar o nome, os eventos que usam este local passam a mostrar o nome novo. Se o nome
            for o de outro local da lista, os dois são juntados.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Salvar texto="Salvar" enviando="Salvando…" />
            <button type="button" className={ui.secundario} onClick={() => setEditing(false)}>
              Cancelar
            </button>
            {state.error && <p className="text-sm text-red-700">{state.error}</p>}
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-base font-extrabold text-[#0b1f3a] [overflow-wrap:anywhere]">
              {location.nome}
              {location.padrao && (
                <span className="ml-2 rounded-full bg-[#f7f1df] px-2 py-0.5 text-xs font-bold text-[#8a6d12]">
                  Padrão
                </span>
              )}
            </p>
            {location.endereco ? (
              <p className="mt-1 text-sm text-[#43536b]">
                {location.endereco} ·{' '}
                <a
                  href={eventLocationMapUrl(location.endereco)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold underline"
                >
                  Abrir no mapa
                </a>
              </p>
            ) : (
              <p className="mt-1 text-sm text-[#6b7487]">Sem endereço</p>
            )}
            {state.success && <p className="mt-1 text-sm text-emerald-800">{state.success}</p>}
          </div>
          {canUpdate && (
            <div className="flex flex-wrap gap-2">
              {!archived && (
                <button type="button" className={ui.secundario} onClick={() => setEditing(true)}>
                  Corrigir
                </button>
              )}
              {!location.padrao && (
                <form action={archiveEventLocationAction}>
                  <input type="hidden" name="id" value={location.id} />
                  <input type="hidden" name="arquivar" value={archived ? 'nao' : 'sim'} />
                  <button type="submit" className={ui.secundario}>
                    {archived ? 'Devolver à lista' : 'Arquivar'}
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      )}
    </li>
  );
}

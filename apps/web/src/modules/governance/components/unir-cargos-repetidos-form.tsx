'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import {
  unirCargosRepetidosAction,
  type UnirCargosRepetidosState,
} from '../actions/governance-actions';

/** Botão que une no banco os registros repetidos de cargo da mesma Gestão. */
export function UnirCargosRepetidosForm({ total }: { total: number }) {
  const [state, action] = useActionState<UnirCargosRepetidosState, FormData>(
    unirCargosRepetidosAction,
    { error: null, resultado: null },
  );

  if (state.resultado) {
    return (
      <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
        {state.resultado.unidos === 1 ? '1 cargo unido' : `${state.resultado.unidos} cargos unidos`}
        , com {state.resultado.removidos}{' '}
        {state.resultado.removidos === 1
          ? 'registro repetido removido'
          : 'registros repetidos removidos'}
        . Os valores anteriores ficam na Auditoria.
      </p>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-3">
      {state.error ? <p className="m-0 text-sm text-red-700">{state.error}</p> : null}
      <Botao total={total} />
    </form>
  );
}

function Botao({ total }: { total: number }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending || total === 0}
      className="min-h-11 w-fit rounded-xl bg-[#0b1f3a] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
    >
      {pending ? 'Unindo…' : 'Unir os registros repetidos'}
    </button>
  );
}

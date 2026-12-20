'use client';

import { useActionState } from 'react';
import {
  createHistoricalVenerablesAction,
  type PublicBiographyActionState,
} from '../actions/public-biography-actions';

export function CreateHistoricalVenerablesForm({ total }: { total: number }) {
  const [state, formAction, pending] = useActionState<PublicBiographyActionState>(
    createHistoricalVenerablesAction,
    { error: null },
  );
  return (
    <form action={formAction} className="mt-4">
      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-[#0b1f3a] px-5 text-[15px] font-extrabold text-white hover:bg-[#12294d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a] disabled:opacity-60"
      >
        {pending
          ? 'Criando…'
          : `Criar ${total} ${total === 1 ? 'cadastro mínimo' : 'cadastros mínimos'}`}
      </button>
      {state.error ? (
        <p className="m-0 mt-2 text-sm font-bold text-red-700">{state.error}</p>
      ) : null}
      {state.success ? (
        <p className="m-0 mt-2 text-sm font-bold text-[#2f6b3a]">{state.success}</p>
      ) : null}
    </form>
  );
}

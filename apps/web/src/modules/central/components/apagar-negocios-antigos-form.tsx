'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import {
  apagarNegociosAntigosAction,
  type ApagarNegociosAntigosState,
} from '../actions/admin-central-actions';

/**
 * Confirmação para apagar os negócios antigos da Central: a pessoa digita
 * APAGAR e aperta o botão, sem janela do navegador.
 */
export function ApagarNegociosAntigosForm({ total }: { total: number }) {
  const [state, action] = useActionState<ApagarNegociosAntigosState, FormData>(
    apagarNegociosAntigosAction,
    { error: null, apagados: null },
  );

  if (state.apagados !== null) {
    return (
      <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
        {state.apagados === 1
          ? '1 negócio antigo apagado.'
          : `${state.apagados} negócios antigos apagados.`}{' '}
        Os valores anteriores ficam registrados na Auditoria.
      </p>
    );
  }

  return (
    <form
      action={action}
      className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50/60 p-4"
    >
      <p className="m-0 text-sm text-red-900">
        Isto apaga os {total} negócios antigos listados acima, de todos os Irmãos. As empresas e
        atividades do VL6 Business não são tocadas. Para confirmar, digite APAGAR.
      </p>
      <label className="flex flex-col gap-1 text-sm font-semibold text-red-900">
        Confirmação
        <input
          name="confirmacao"
          autoComplete="off"
          className="min-h-11 w-full max-w-xs rounded-xl border border-red-300 bg-white px-3 py-2 font-normal"
        />
      </label>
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
      className="min-h-11 w-fit rounded-xl bg-red-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
    >
      {pending ? 'Apagando…' : 'Apagar os negócios antigos'}
    </button>
  );
}

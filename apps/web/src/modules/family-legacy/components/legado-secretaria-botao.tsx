'use client';

import { useActionState } from 'react';
import { excluirLacoSecretariaAction, type LegadoActionState } from '../actions/legado-actions';

const VAZIO: LegadoActionState = { error: null };

export function LegadoSecretariaBotao({ lacoId, nome }: { lacoId: string; nome: string }) {
  const [estado, enviar, enviando] = useActionState(excluirLacoSecretariaAction, VAZIO);
  return (
    <form
      action={enviar}
      onSubmit={(e) => {
        if (!window.confirm(`Excluir o laço com ${nome}? Fica registrado na Auditoria.`))
          e.preventDefault();
      }}
      className="inline-flex items-center gap-2"
    >
      <input type="hidden" name="relationshipId" value={lacoId} />
      <button
        type="submit"
        disabled={enviando}
        className="inline-flex min-h-11 items-center text-sm font-extrabold text-[#8a6d12] underline decoration-[#c9a227] decoration-2 underline-offset-4"
      >
        {enviando ? 'Aguarde…' : 'Excluir'}
      </button>
      {estado.error ? (
        <span className="text-xs font-bold text-[#9b2c2c]">{estado.error}</span>
      ) : null}
    </form>
  );
}

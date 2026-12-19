'use client';

import { useActionState } from 'react';
import { PERFIL_GESTAO_KEYS, PERFIS_GESTAO, type PerfilGestaoKey } from '@vl6/shared';
import {
  salvarPerfisAction,
  type PerfisState,
} from '@/modules/identity-access/actions/perfis-actions';

interface Linha {
  id: string;
  nome: string;
  papel: string;
  manuais: PerfilGestaoKey[];
  doCargo: PerfilGestaoKey[];
}

const inicial: PerfisState = { error: null };

export function FormularioPerfis({ linha }: { linha: Linha }) {
  const [state, action, pending] = useActionState(salvarPerfisAction.bind(null, linha.id), inicial);
  return (
    <form
      action={action}
      className="border-border bg-surface flex flex-col gap-3 rounded-2xl border px-4 py-3"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="m-0 font-semibold">{linha.nome}</p>
        <p className="text-muted m-0 text-xs">Papel: {linha.papel}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {PERFIL_GESTAO_KEYS.map((chave) => {
          const doCargo = linha.doCargo.includes(chave);
          return (
            <label
              key={chave}
              className="border-border flex min-h-10 items-center gap-2 rounded-full border px-3 text-sm"
              title={doCargo ? 'Vem do cargo na Gestão vigente' : PERFIS_GESTAO[chave].descricao}
            >
              <input
                type="checkbox"
                name={doCargo ? undefined : 'perfil'}
                value={chave}
                defaultChecked={doCargo || linha.manuais.includes(chave)}
                disabled={doCargo}
              />
              {PERFIS_GESTAO[chave].nome}
              {doCargo ? ' (cargo)' : ''}
            </label>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="bg-primary rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          {pending ? 'Salvando…' : 'Salvar'}
        </button>
        {state.error ? <p className="m-0 text-sm text-red-700">{state.error}</p> : null}
        {state.success ? <p className="m-0 text-sm text-emerald-800">{state.success}</p> : null}
      </div>
    </form>
  );
}

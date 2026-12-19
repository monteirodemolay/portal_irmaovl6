'use client';

import { useActionState } from 'react';
import {
  salvarSexoDosFilhosAction,
  type SexoFilhosState,
} from '@/modules/membership/actions/family-sex-actions';

export interface LinhaFilho {
  memberId: string;
  filhoId: string;
  irmao: string;
  situacao: string;
  nome: string;
  salvo: 'M' | 'F' | null;
  sugestao: 'M' | 'F' | null;
}

const inicial: SexoFilhosState = { error: null };

export function FormularioSexoFilhos({ linhas }: { linhas: LinhaFilho[] }) {
  const [state, action, pending] = useActionState(salvarSexoDosFilhosAction, inicial);
  if (linhas.length === 0) {
    return <p className="text-muted text-sm">Nenhum filho cadastrado ainda.</p>;
  }
  return (
    <form action={action} className="flex min-w-0 flex-col gap-4">
      <ul key={state.salvoEm ?? 0} className="m-0 grid list-none gap-2 p-0">
        {linhas.map((linha) => {
          const marca = linha.salvo ? 'Salvo' : linha.sugestao ? 'Sugestão' : 'Dúvida';
          return (
            <li
              key={`${linha.memberId}-${linha.filhoId}`}
              className="border-border bg-surface flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3"
            >
              <div className="min-w-0">
                <p className="m-0 font-semibold">{linha.nome}</p>
                <p className="text-muted m-0 text-xs">
                  Ir. {linha.irmao}
                  {linha.situacao !== 'ativo' ? ` · ${linha.situacao}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={
                    marca === 'Dúvida'
                      ? 'rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900'
                      : marca === 'Sugestão'
                        ? 'rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-900'
                        : 'rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-900'
                  }
                >
                  {marca}
                </span>
                <select
                  name={`sexo__${linha.memberId}__${linha.filhoId}`}
                  defaultValue={linha.salvo ?? linha.sugestao ?? ''}
                  aria-label={`${linha.nome}: filho ou filha`}
                  className="border-border bg-surface h-10 rounded-xl border px-3 text-sm"
                >
                  <option value="">Não informado</option>
                  <option value="M">Filho</option>
                  <option value="F">Filha</option>
                </select>
              </div>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="bg-primary rounded-xl px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
        >
          {pending ? 'Salvando…' : 'Salvar'}
        </button>
        {state.error ? <p className="text-sm text-red-700">{state.error}</p> : null}
        {state.success ? <p className="text-sm text-emerald-800">{state.success}</p> : null}
      </div>
    </form>
  );
}

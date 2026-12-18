'use client';

import { useActionState } from 'react';
import {
  blockTestUserAction,
  createTestUserAction,
  reactivateTestUserAction,
  resetTestUserPasswordAction,
  type TestUserActionState,
} from '../actions/test-user-actions';

const initialState: TestUserActionState = {};

function Result({ state }: { state: TestUserActionState }) {
  if (!state.error && !state.success) return null;
  return (
    <div
      role="status"
      className="mt-4 rounded-2xl border border-[#d8c49a] bg-[#fffaf0] p-4 text-sm leading-6 text-[#17365d]"
    >
      {state.error ? <p className="font-semibold text-red-800">{state.error}</p> : null}
      {state.success ? <p>{state.success}</p> : null}
      {state.temporaryPassword ? (
        <div className="mt-3 rounded-xl bg-[#0b2340] p-4 text-white">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#e5c878]">
            Senha da conta teste
          </p>
          <code className="mt-2 block break-all text-base font-bold">
            {state.temporaryPassword}
          </code>
          <p className="mt-2 text-xs leading-5 text-white/80">
            Copie e guarde no seu gerenciador de senhas agora. Ao sair desta tela, ela não poderá
            ser mostrada de novo; será preciso gerar outra.
          </p>
        </div>
      ) : null}
    </div>
  );
}

export function TestUserPanel({ exists, blocked }: { exists: boolean; blocked: boolean }) {
  const [createState, createAction, creating] = useActionState(createTestUserAction, initialState);
  const [resetState, resetAction, resetting] = useActionState(
    resetTestUserPasswordAction,
    initialState,
  );
  const [blockState, blockAction, blocking] = useActionState(blockTestUserAction, initialState);
  const [reactivateState, reactivateAction, reactivating] = useActionState(
    reactivateTestUserAction,
    initialState,
  );

  if (!exists) {
    return (
      <div>
        <form action={createAction}>
          <button
            type="submit"
            disabled={creating}
            className="min-h-12 w-full rounded-full bg-[#0b2340] px-5 py-3 text-sm font-bold text-white disabled:opacity-60 sm:w-auto"
          >
            {creating ? 'Criando conta teste...' : 'Criar conta teste invisível'}
          </button>
        </form>
        <Result state={createState} />
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <form action={resetAction}>
          <button
            type="submit"
            disabled={resetting}
            className="min-h-12 w-full rounded-full bg-[#0b2340] px-5 py-3 text-sm font-bold text-white disabled:opacity-60 sm:w-auto"
          >
            {resetting ? 'Gerando...' : 'Gerar nova senha'}
          </button>
        </form>
        {blocked ? (
          <form action={reactivateAction}>
            <button
              type="submit"
              disabled={reactivating}
              className="min-h-12 w-full rounded-full border border-[#0b2340] bg-white px-5 py-3 text-sm font-bold text-[#0b2340] disabled:opacity-60 sm:w-auto"
            >
              {reactivating ? 'Reativando...' : 'Reativar conta teste'}
            </button>
          </form>
        ) : (
          <form action={blockAction}>
            <button
              type="submit"
              disabled={blocking}
              className="min-h-12 w-full rounded-full border border-red-800 bg-white px-5 py-3 text-sm font-bold text-red-800 disabled:opacity-60 sm:w-auto"
            >
              {blocking ? 'Bloqueando...' : 'Bloquear conta teste'}
            </button>
          </form>
        )}
      </div>
      <Result state={resetState} />
      <Result state={blockState} />
      <Result state={reactivateState} />
    </div>
  );
}

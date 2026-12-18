'use client';

import { useActionState, type ReactNode } from 'react';
import type { BusinessActionState } from '../actions/business-actions';
import { botaoPrimario } from './ui';

type Acao = (prev: BusinessActionState, form: FormData) => Promise<BusinessActionState>;

/**
 * Formulário com retorno visível (erro em vermelho, sucesso em verde) e
 * botão que mostra "Salvando…" enquanto a ação roda.
 */
export function FormBusiness({
  action,
  children,
  rotuloBotao = 'Salvar',
  classeBotao = botaoPrimario,
  className = 'grid min-w-0 gap-3',
  semBotao = false,
  resetar = false,
}: {
  action: Acao;
  children: ReactNode;
  rotuloBotao?: string;
  classeBotao?: string;
  className?: string;
  semBotao?: boolean;
  resetar?: boolean;
}) {
  const [estado, executar, pendente] = useActionState(action, { error: null });
  return (
    <form
      action={executar}
      className={className}
      key={resetar && estado.success ? estado.success + Date.now() : undefined}
    >
      {children}
      {estado.error && (
        <p
          role="alert"
          className="rounded-2xl bg-[#fdecea] px-3 py-2 text-sm font-bold text-[#8a1c1c]"
        >
          {estado.error}
        </p>
      )}
      {estado.success && (
        <p
          role="status"
          className="rounded-2xl bg-[#e7f3e3] px-3 py-2 text-sm font-bold text-[#2f5a2a]"
        >
          {estado.success}
        </p>
      )}
      {!semBotao && (
        <div>
          <button type="submit" className={classeBotao} disabled={pendente}>
            {pendente ? 'Salvando…' : rotuloBotao}
          </button>
        </div>
      )}
    </form>
  );
}

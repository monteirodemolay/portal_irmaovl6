'use client';

import { useState, useTransition } from 'react';
import { Button } from '@vl6/ui';

/** Restaurar é igual para todo tipo de item; a ação de cada módulo confere a permissão. */
export function RestaurarBotao({
  acao,
  nome,
}: {
  acao: () => Promise<{ error: string | null }>;
  nome: string;
}) {
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);

  return (
    <div className="grid justify-items-end gap-1 text-right">
      <Button
        type="button"
        size="sm"
        disabled={pendente}
        aria-label={`Restaurar ${nome}`}
        onClick={() =>
          iniciar(async () => {
            setErro(null);
            setErro((await acao()).error);
          })
        }
      >
        {pendente ? 'Restaurando…' : 'Restaurar'}
      </Button>
      {erro && (
        <p role="alert" className="m-0 text-xs text-red-700">
          {erro}
        </p>
      )}
    </div>
  );
}

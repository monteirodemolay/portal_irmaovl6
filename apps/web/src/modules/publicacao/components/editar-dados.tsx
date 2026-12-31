'use client';

import { useState, type ReactNode } from 'react';
import { gestaoUi as ui } from '@/components/gestao-ui';
import { useParte } from './partes-da-ficha';

/** Dados à vista; o formulário abre por cima do resumo, na mesma tela. */
export function EditarDados({
  resumo,
  incompleto,
  children,
}: {
  resumo: Array<{ nome: string; valor: string }>;
  incompleto: boolean;
  /** Formulário; ausente para quem só consulta. */
  children?: ReactNode;
}) {
  const [aberto, setAberto] = useState(incompleto);
  const parte = useParte();
  const editando = Boolean(children) && (aberto || parte === 'dados');
  return (
    <div className={ui.cartao}>
      <div className="flex items-center justify-between gap-3">
        <h2 className={ui.subtitulo}>Dados</h2>
        {children ? (
          <button
            type="button"
            aria-expanded={editando}
            onClick={() => setAberto(!aberto)}
            className="hidden min-h-9 shrink-0 text-sm font-extrabold text-[#7d6210] lg:block"
          >
            {editando ? 'Fechar' : 'Editar'}
          </button>
        ) : null}
      </div>
      {editando ? null : (
        <dl className="m-0 mt-3 grid gap-3 sm:grid-cols-2">
          {resumo.map((item) => (
            <div key={item.nome} className="min-w-0">
              <dt className="text-xs font-bold text-[#6b5a22]">{item.nome}</dt>
              <dd className="m-0 text-[15px] text-[#0b1f3a] [overflow-wrap:anywhere]">
                {item.valor}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {children ? <div className={editando ? 'mt-4' : 'hidden'}>{children}</div> : null}
    </div>
  );
}

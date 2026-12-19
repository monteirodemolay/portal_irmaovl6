import type { ReactNode } from 'react';
import { AjudaBotao } from '@/modules/admin/components/ajuda-botao';

/**
 * Seção da ficha do Irmão que abre e fecha (decisão de Luís, 19/12/2026):
 * a ficha fica organizada em partes, e cada parte mostra o que falta
 * preencher sem precisar abrir.
 */
export function SecaoFicha({
  titulo,
  resumo,
  faltas = [],
  ajuda,
  aberta = false,
  children,
}: {
  titulo: string;
  resumo: string;
  faltas?: string[];
  ajuda: string;
  aberta?: boolean;
  children: ReactNode;
}) {
  return (
    <details
      open={aberta}
      className="group rounded-3xl border border-[#e2d5b5] bg-[#fffdf7] shadow-[0_6px_18px_rgba(16,36,63,0.06)]"
    >
      <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-3 px-5 py-4">
        <span className="min-w-0">
          <span className="font-display block text-xl font-semibold text-[#0b1f3a]">{titulo}</span>
          <span className="block text-sm text-[#5b687d]">
            {faltas.length > 0 ? (
              <span className="font-semibold text-amber-800">Falta: {faltas.join(', ')}</span>
            ) : (
              resumo
            )}
          </span>
        </span>
        <span className="flex items-center gap-2">
          <AjudaBotao titulo={titulo}>{ajuda}</AjudaBotao>
          <span
            aria-hidden="true"
            className="text-xl text-[#8a6d12] transition-transform group-open:rotate-180"
          >
            ⌄
          </span>
        </span>
      </summary>
      <div className="flex flex-col gap-4 border-t border-[#eee4cc] px-3 py-4 sm:px-5">
        {children}
      </div>
    </details>
  );
}

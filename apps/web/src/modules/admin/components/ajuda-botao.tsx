'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';

/**
 * Botão "?" ao lado de cada ação da Gestão VL6 (decisão de Luís,
 * 19/12/2026): explica em poucas linhas o que fazer ali, sem sair da tela.
 */
export function AjudaBotao({ titulo, children }: { titulo: string; children: ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const id = useId();
  const caixa = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!aberto) return;
    const fechar = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent) {
        if (event.key === 'Escape') setAberto(false);
        return;
      }
      if (caixa.current && !caixa.current.contains(event.target as Node)) setAberto(false);
    };
    document.addEventListener('mousedown', fechar);
    document.addEventListener('keydown', fechar);
    return () => {
      document.removeEventListener('mousedown', fechar);
      document.removeEventListener('keydown', fechar);
    };
  }, [aberto]);

  return (
    <span ref={caixa} className="relative inline-flex">
      <button
        type="button"
        aria-label={`Como fazer: ${titulo}`}
        aria-expanded={aberto}
        aria-controls={id}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setAberto((v) => !v);
        }}
        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#c9a24a] bg-[#fffdf7] text-sm font-bold text-[#8a6d12] hover:bg-[#f7f1df] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a]"
      >
        ?
      </button>
      {aberto ? (
        <span
          id={id}
          role="note"
          className="absolute right-0 top-10 z-30 block w-[min(20rem,80vw)] rounded-2xl border border-[#e2d5b5] bg-[#fffdf7] p-4 text-left text-sm leading-6 text-[#1b2340] shadow-[0_14px_34px_rgba(16,36,63,0.16)]"
        >
          <strong className="mb-1 block text-[15px] text-[#0b1f3a]">{titulo}</strong>
          {children}
        </span>
      ) : null}
    </span>
  );
}

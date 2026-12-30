'use client';

import { useEffect } from 'react';
import Link from '@/components/link';

/** Fecha a parte aberta, sem sair do lugar. Ao abrir, leva a tela até a parte. */
export function ConcluirEdicao({ parte }: { parte: string }) {
  useEffect(() => {
    const alvo = document.getElementById(`parte-${parte}`);
    const topo = alvo?.getBoundingClientRect().top ?? 0;
    if (topo < 0 || topo > window.innerHeight * 0.35) alvo?.scrollIntoView({ block: 'start' });
  }, [parte]);
  return (
    <Link
      href="?"
      scroll={false}
      className="inline-flex min-h-9 shrink-0 items-center rounded-full bg-[#0b1f3a] px-4 text-sm font-extrabold text-white no-underline hover:bg-[#13294a]"
    >
      Concluir
    </Link>
  );
}

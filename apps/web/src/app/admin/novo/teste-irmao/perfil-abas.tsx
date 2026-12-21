'use client';

import { useState, type ReactNode } from 'react';

/**
 * Abas do perfil no celular (Sobre, Caminho, Família, Trabalho). No
 * computador todas as seções aparecem lado a lado, sem abas: o conteúdo é
 * o mesmo, só a disposição muda.
 */
export function PerfilAbas({
  paineis,
}: {
  paineis: Array<{ id: string; rotulo: string; conteudo: ReactNode; largo?: boolean }>;
}) {
  const [ativa, setAtiva] = useState(paineis[0]?.id ?? '');
  return (
    <div className="min-w-0">
      <div
        role="tablist"
        aria-label="Seções do perfil"
        className={`sticky top-0 z-10 -mx-4 border-b border-[#e4dcc6] bg-[#f8f4ea] px-4 md:hidden ${
          paineis.length > 4
            ? 'flex overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
            : 'grid'
        }`}
        style={
          paineis.length > 4
            ? undefined
            : { gridTemplateColumns: `repeat(${paineis.length}, minmax(0, 1fr))` }
        }
      >
        {paineis.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={ativa === p.id}
            aria-controls={`painel-${p.id}`}
            onClick={() => setAtiva(p.id)}
            className={`min-h-12 shrink-0 border-b-[3px] text-sm font-extrabold ${
              paineis.length > 4 ? 'px-3' : ''
            } ${
              ativa === p.id
                ? 'border-[#c9a54a] text-[#0b1f3a]'
                : 'border-transparent text-[#5b6472]'
            }`}
          >
            {p.rotulo}
          </button>
        ))}
      </div>
      <div className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 md:mt-0 md:grid-cols-2">
        {paineis.map((p) => (
          <section
            key={p.id}
            id={`painel-${p.id}`}
            role="tabpanel"
            aria-label={p.rotulo}
            className={`min-w-0 md:block md:rounded-[20px] md:border md:border-[#e4dcc6] md:bg-white md:p-6 ${
              p.largo ? 'md:col-span-2' : ''
            } ${ativa === p.id ? 'block' : 'hidden'}`}
          >
            <h2 className="font-display m-0 hidden text-[26px] font-bold text-[#0b1f3a] md:block">
              {p.rotulo}
            </h2>
            <div className="md:mt-3">{p.conteudo}</div>
          </section>
        ))}
      </div>
    </div>
  );
}

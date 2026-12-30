'use client';

import { useEffect, useState, type ReactNode } from 'react';

/**
 * Abas do perfil no celular. No computador todas as seções aparecem na mesma
 * página, sem abas: o conteúdo é o mesmo, só a disposição muda. As abas
 * quebram em duas linhas quando são muitas, para nenhuma ficar cortada nem
 * escondida para o lado (30/12/2026). Tudo que é do perfil mora dentro de um
 * painel: conteúdo solto depois das abas apareceria embaixo de todas.
 */
export function PerfilAbas({
  paineis,
  inicial,
}: {
  paineis: Array<{
    id: string;
    rotulo: string;
    /** Título por extenso, no computador. */
    titulo?: string;
    conteudo: ReactNode;
    largo?: boolean;
  }>;
  /** Aba da parte em edição. */
  inicial?: string;
}) {
  const [ativa, setAtiva] = useState(inicial ?? paineis[0]?.id ?? '');
  useEffect(() => {
    if (inicial) setAtiva(inicial);
  }, [inicial]);
  const colunas = paineis.length > 4 ? Math.ceil(paineis.length / 2) : paineis.length;
  return (
    <div className="min-w-0">
      <div
        role="tablist"
        aria-label="Seções do perfil"
        className="grid gap-1.5 rounded-2xl border border-[#e4dcc6] bg-[#f8f4ea] p-1.5 md:hidden"
        style={{ gridTemplateColumns: `repeat(${colunas}, minmax(0, 1fr))` }}
      >
        {paineis.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={ativa === p.id}
            aria-controls={`painel-${p.id}`}
            onClick={() => setAtiva(p.id)}
            className={`min-h-11 min-w-0 rounded-xl px-0 text-[12.5px] font-extrabold tracking-[-0.01em] ${
              ativa === p.id ? 'bg-[#0b1f3a] text-white' : 'bg-white text-[#43536b]'
            }`}
          >
            {p.rotulo}
          </button>
        ))}
      </div>
      <div className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 md:mt-0 md:grid-cols-2">
        {paineis.map((p) => (
          <div
            key={p.id}
            id={`painel-${p.id}`}
            role="tabpanel"
            aria-label={p.titulo ?? p.rotulo}
            className={`min-w-0 md:block md:rounded-[20px] md:border md:border-[#e4dcc6] md:bg-white md:p-6 ${
              p.largo ? 'md:col-span-2' : ''
            } ${ativa === p.id ? 'block' : 'hidden'}`}
          >
            <h2 className="font-display m-0 hidden text-[26px] font-bold text-[#0b1f3a] md:block">
              {p.titulo ?? p.rotulo}
            </h2>
            <div className="md:mt-3">{p.conteudo}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

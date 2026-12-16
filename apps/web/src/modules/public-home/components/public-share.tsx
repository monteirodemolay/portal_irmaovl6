'use client';

import { useState } from 'react';

/** Compartilhar do modelo: WhatsApp, Facebook e copiar link. Só sai o
 * endereço público da página, por ação de quem está lendo. */
export function PublicShare({ path, titulo }: { path: string; titulo: string }) {
  const [copiado, setCopiado] = useState(false);
  const url = `https://portal.vl6.com.br${path}`;
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`${titulo} ${url}`)}`;
  const facebook = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
  const pill =
    'inline-flex min-h-10 items-center gap-2 rounded-full border border-[#d6ccb4] bg-white px-4 text-[13px] font-bold text-[#13234f]';

  return (
    <div className="flex flex-wrap items-center gap-2.5" aria-label="Compartilhar">
      <span className="mr-1 text-[13px] font-extrabold tracking-[0.08em] text-[#13234f]">
        COMPARTILHAR
      </span>
      <a href={whatsapp} target="_blank" rel="noreferrer" className={pill}>
        WhatsApp
      </a>
      <a href={facebook} target="_blank" rel="noreferrer" className={pill}>
        Facebook
      </a>
      <button
        type="button"
        className={pill}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopiado(true);
          } catch {
            setCopiado(false);
          }
        }}
      >
        {copiado ? 'Link copiado' : 'Copiar link'}
      </button>
    </div>
  );
}

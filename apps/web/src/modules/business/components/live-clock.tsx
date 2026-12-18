'use client';

import { useEffect, useState } from 'react';

/** Relógio ao vivo da tela de benefício: print não vale. */
export function LiveClock() {
  const [agora, setAgora] = useState<Date | null>(null);
  useEffect(() => {
    setAgora(new Date());
    const t = setInterval(() => setAgora(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!agora) return <div className="h-[72px]" aria-hidden />;
  const hora = agora.toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo' });
  const data = agora.toLocaleDateString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  return (
    <div aria-live="off">
      <div className="text-[44px] font-extrabold tabular-nums leading-none tracking-wide">
        {hora}
      </div>
      <div className="mt-1 text-sm text-[#d9e0ec]">{data}</div>
    </div>
  );
}

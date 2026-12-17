'use client';

import { useState } from 'react';

// Foto real do Banco de Dados com reserva elegante: se a foto faltar ou
// falhar ao carregar, mostra iniciais, nunca texto cortado no círculo.
export function FotoIrmao({
  fotoUrl,
  nome,
  tamanho = 'grande',
}: {
  fotoUrl: string | null;
  nome: string;
  tamanho?: 'grande' | 'pequena';
}) {
  const [falhou, setFalhou] = useState(false);
  const iniciais = nome
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0])
    .join('')
    .toUpperCase();
  const classe =
    tamanho === 'grande'
      ? 'h-24 w-24 border-4 text-4xl'
      : 'h-11 w-11 border-2 text-base';
  if (!fotoUrl || falhou) {
    return (
      <span
        aria-hidden="true"
        className={`font-display flex shrink-0 items-center justify-center rounded-full border-[#c9a227] bg-[#f7f1df] font-bold text-[#0b1f3a] ${classe}`}
      >
        {iniciais || 'VL'}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={fotoUrl}
      alt=""
      onError={() => setFalhou(true)}
      className={`shrink-0 rounded-full border-[#c9a227] object-cover ${classe}`}
    />
  );
}

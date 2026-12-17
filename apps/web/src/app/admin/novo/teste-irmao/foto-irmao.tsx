'use client';

import { useEffect, useRef, useState } from 'react';

// Foto real do Banco de Dados com reserva elegante: se a foto faltar ou
// falhar ao carregar, mostra iniciais, nunca ícone quebrado nem texto
// cortado no círculo. O erro pode acontecer antes da hidratação, por isso
// conferimos também se a imagem já terminou de carregar sem largura.
function normalizarFotoUrl(fotoUrl: string | null): string | null {
  const url = fotoUrl?.trim();
  if (!url) return null;
  if (url.startsWith('//')) return `https:${url}`;
  if (/^(https?:|data:|blob:|\/)/.test(url)) return url;
  // Cadastro antigo pode guardar só o identificador da mídia do Wix.
  if (url.includes('~mv2')) return `https://static.wixstatic.com/media/${url}`;
  return url;
}

export function FotoIrmao({
  fotoUrl,
  nome,
  tamanho = 'grande',
}: {
  fotoUrl: string | null;
  nome: string;
  tamanho?: 'grande' | 'pequena';
}) {
  const src = normalizarFotoUrl(fotoUrl);
  const [falhou, setFalhou] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    setFalhou(false);
  }, [src]);

  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) setFalhou(true);
  }, [src, falhou]);

  const iniciais = nome
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0])
    .join('')
    .toUpperCase();
  const classe =
    tamanho === 'grande'
      ? 'h-20 w-20 border-4 text-3xl sm:h-24 sm:w-24 sm:text-4xl'
      : 'h-10 w-10 border-2 text-sm';
  if (!src || falhou) {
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
      ref={imgRef}
      src={src}
      alt=""
      referrerPolicy="no-referrer"
      onError={() => setFalhou(true)}
      className={`shrink-0 rounded-full border-[#c9a227] object-cover ${classe}`}
    />
  );
}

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
  esmaecida = false,
  ajuste = null,
}: {
  fotoUrl: string | null;
  nome: string;
  tamanho?: 'grande' | 'pequena' | 'hero' | 'quadrada' | 'redonda';
  /** Hero de boas-vindas: bordas esmaecidas, rosto limpo (mock-up aprovado). */
  esmaecida?: boolean;
  /** Enquadramento salvo pelo Irmão em Editar Perfil (zoom e posição). */
  ajuste?: { zoom: number; x: number; y: number } | null;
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
    if (tamanho === 'redonda') {
      return (
        <span
          aria-hidden="true"
          className="font-display flex h-28 w-28 shrink-0 items-center justify-center rounded-full border-4 border-[#f8f4ea] bg-[#d9c9a0] text-4xl font-bold text-[#0b1f3a] md:h-36 md:w-36 md:border-white md:text-5xl"
        >
          {iniciais || 'VL'}
        </span>
      );
    }
    if (tamanho === 'quadrada') {
      return (
        <span
          aria-hidden="true"
          className="font-display flex h-[88px] w-[88px] shrink-0 items-center justify-center rounded-2xl bg-[#f7f1df] text-3xl font-bold text-[#0b1f3a]"
        >
          {iniciais || 'VL'}
        </span>
      );
    }
    if (tamanho === 'hero') {
      return (
        <span
          aria-hidden="true"
          className="font-display flex aspect-square w-full items-center justify-center bg-[#f7f1df] text-6xl font-bold text-[#0b1f3a] md:aspect-auto md:min-h-[520px]"
        >
          {iniciais || 'VL'}
        </span>
      );
    }
    return (
      <span
        aria-hidden="true"
        className={`font-display flex shrink-0 items-center justify-center rounded-full border-[#c9a227] bg-[#f7f1df] font-bold text-[#0b1f3a] ${classe}`}
      >
        {iniciais || 'VL'}
      </span>
    );
  }
  if (tamanho === 'redonda') {
    // Perfil do Irmão visto por outro (mock-up aprovado em 18/12/2026):
    // foto redonda sobre a capa azul-noite, com o selo do grau no canto.
    return (
      <span className="relative block h-28 w-28 shrink-0 overflow-hidden rounded-full border-4 border-[#f8f4ea] bg-[#d9d9d9] md:h-36 md:w-36 md:border-white">
        <img
          ref={imgRef}
          src={src}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFalhou(true)}
          style={{
            objectPosition: `${ajuste?.x ?? 50}% ${ajuste?.y ?? 20}%`,
            transform: (ajuste?.zoom ?? 1) > 1 ? `scale(${ajuste?.zoom})` : undefined,
          }}
          className="absolute inset-0 h-full w-full object-cover"
        />
      </span>
    );
  }
  if (tamanho === 'quadrada') {
    // Primeira tela leve (mock-up aprovado em 18/12/2026): foto quadrada,
    // rosto inteiro, esmaecimento discreto só embaixo, enquadramento salvo.
    return (
      <span className="relative block h-[88px] w-[88px] shrink-0 overflow-hidden rounded-2xl bg-[#d9d9d9]">
        <img
          ref={imgRef}
          src={src}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFalhou(true)}
          style={{
            objectPosition: `${ajuste?.x ?? 50}% ${ajuste?.y ?? 0}%`,
            transform: (ajuste?.zoom ?? 1) > 1 ? `scale(${ajuste?.zoom})` : undefined,
          }}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-gradient-to-b from-transparent to-black/25"
        />
      </span>
    );
  }
  if (tamanho === 'hero') {
    // Foto quadrada do mock-up aprovado em 17/12/2026: rosto inteiro,
    // sem corte lateral, esmaecimento somente embaixo para o azul.
    const zoom = ajuste?.zoom ?? 1;
    const posX = ajuste?.x ?? 50;
    const posY = ajuste?.y ?? 0;
    return (
      <span className="relative block aspect-square w-full min-w-0 overflow-hidden bg-[#d9d9d9] md:aspect-auto md:min-h-[520px]">
        <img
          ref={imgRef}
          src={src}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFalhou(true)}
          style={{
            objectPosition: `${posX}% ${posY}%`,
            transform: zoom > 1 ? `scale(${zoom})` : undefined,
            WebkitMaskImage:
              'linear-gradient(to bottom, #000 76%, rgba(0,0,0,.82) 90%, transparent 100%)',
            maskImage:
              'linear-gradient(to bottom, #000 76%, rgba(0,0,0,.82) 90%, transparent 100%)',
          }}
          className="absolute inset-0 h-full w-full max-w-full object-contain"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-[#0b1f3a]"
        />
      </span>
    );
  }
  return (
    <img
      ref={imgRef}
      src={src}
      alt=""
      referrerPolicy="no-referrer"
      onError={() => setFalhou(true)}
      style={
        esmaecida
          ? {
              objectPosition: 'center 18%',
              WebkitMaskImage:
                'radial-gradient(circle at 50% 42%, #000 68%, rgba(0,0,0,.88) 82%, transparent 100%)',
              maskImage:
                'radial-gradient(circle at 50% 42%, #000 68%, rgba(0,0,0,.88) 82%, transparent 100%)',
            }
          : undefined
      }
      className={`shrink-0 rounded-full border-[#c9a227] object-cover ${classe}`}
    />
  );
}

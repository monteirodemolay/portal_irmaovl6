'use client';

import * as React from 'react';
import { cn } from '../lib/cn';

export interface PageHeroProps {
  /** Selo curto em maiúsculas acima do título (ex. nome da Loja, saudação). */
  kicker: string;
  kickerIcon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Legenda pequena e discreta abaixo da descrição (ex. nome do Templo). */
  meta?: React.ReactNode;
  /** Foto de fundo (`Tenant.heroPhotos[pageKey]`, via `resolveHeroPhoto`). Sem foto, cai no gradiente institucional. */
  photoUrl?: string | null;
  /** Enquadramento vertical da foto, 0–100. */
  photoPosicao?: number;
  /** Conteúdo abaixo da descrição — busca, filtros, controles de foto (admin). */
  actions?: React.ReactNode;
  /** Conteúdo à direita em telas largas (ex. card de destaque). */
  side?: React.ReactNode;
  className?: string;
}

/**
 * Cabeçalho institucional padrão de toda página de topo do Portal — mesmo
 * visual em `/irmaos`, `/dashboard`, `/acervo`, `/paramaconicas` etc., com
 * ou sem foto de fundo. Substitui os cabeçalhos que cada página inventava
 * por conta própria (gradientes e paddings levemente diferentes entre si).
 * Páginas de detalhe/listagem interna (ex. `/acervo/gestoes/[id]`) usam o
 * `AcervoPageHeader`, mais leve — colocar este hero cheio em toda subpágina
 * pesaria a navegação sem ganho visual.
 */
export function PageHero({
  kicker,
  kickerIcon,
  title,
  description,
  meta,
  photoUrl,
  photoPosicao,
  actions,
  side,
  className,
}: PageHeroProps) {
  // Foto quebrada/expirada não pode deixar imagem fantasma nem área vazia:
  // ao falhar o carregamento, cai no gradiente institucional.
  const [photoFailed, setPhotoFailed] = React.useState(false);
  const showPhoto = Boolean(photoUrl) && !photoFailed;
  return (
    <section
      className={cn(
        'from-primary via-primary to-primary-dark ring-accent/30 relative isolate overflow-hidden rounded-[28px] bg-gradient-to-br text-white shadow-md ring-1',
        className,
      )}
    >
      <div className="bg-accent/15 pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full blur-3xl" />
      <div className="border-accent/25 pointer-events-none absolute -bottom-24 -right-10 h-64 w-64 rounded-full border" />
      <div className="bg-accent pointer-events-none absolute inset-x-0 bottom-0 h-[3px] opacity-80" />
      {showPhoto && (
        <>
          <img
            src={photoUrl ?? undefined}
            alt=""
            className="absolute inset-0 -z-20 h-full w-full object-cover"
            style={{ objectPosition: `center ${photoPosicao ?? 50}%` }}
            onError={() => setPhotoFailed(true)}
          />
          <div className="from-primary-dark/95 via-primary-dark/80 to-primary-dark/40 absolute inset-0 -z-10 bg-gradient-to-r" />
        </>
      )}

      <div className="relative flex min-w-0 flex-col gap-6 p-5 pb-7 sm:p-9 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 max-w-2xl flex-col gap-3">
          <span className="text-accent flex items-center gap-2 text-xs font-bold uppercase tracking-[0.19em]">
            {kickerIcon}
            {kicker}
          </span>
          <h1 className="font-display break-words text-4xl font-bold leading-[1.05] [overflow-wrap:anywhere] sm:text-5xl">
            {title}
          </h1>
          {description && (
            <p className="max-w-xl text-[15px] leading-relaxed text-white/85">{description}</p>
          )}
          {meta && <p className="text-accent/90 text-xs">{meta}</p>}
          {actions && (
            <div className="mt-1 flex min-w-0 max-w-full flex-wrap items-center gap-3 [&>*]:max-w-full">
              {actions}
            </div>
          )}
        </div>
        {side && <div className="w-full min-w-0 max-w-full lg:w-auto lg:shrink-0">{side}</div>}
      </div>
    </section>
  );
}

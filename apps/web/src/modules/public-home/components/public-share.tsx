'use client';

import { useEffect, useState } from 'react';

/**
 * Compartilhar padrão das páginas públicas, modelo 4 aprovado por Luís
 * em 17/12/2026: linha discreta estilo jornal, rótulo pequeno e ícones
 * circulares. Fica sempre abaixo do conteúdo e da assinatura do autor.
 * Só sai o endereço público da página, por ação de quem está lendo.
 */
export function PublicShare({ path, titulo }: { path: string; titulo: string }) {
  const [copiado, setCopiado] = useState(false);
  const caminhoPublico =
    (path.startsWith('/') ? path : `/${path}`).replace(/^\/inicio(?=\/|$)/, '') || '/';
  const url = `https://www.vl6.com.br${caminhoPublico}`;
  const texto = `${titulo} ${url}`;
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(texto)}`;
  const facebook = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
  const x = `https://twitter.com/intent/tweet?text=${encodeURIComponent(titulo)}&url=${encodeURIComponent(url)}`;
  const email = `mailto:?subject=${encodeURIComponent(titulo)}&body=${encodeURIComponent(`${titulo}\n\n${url}`)}`;
  const icone =
    'grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[#d8c98f] bg-[#fffdf8] text-[#0d1b2a] transition-colors hover:border-[#0d1b2a] hover:bg-[#0d1b2a] hover:text-white focus-visible:border-[#0d1b2a] focus-visible:bg-[#0d1b2a] focus-visible:text-white focus-visible:outline-none';

  useEffect(() => {
    if (!copiado) return;
    const timer = window.setTimeout(() => setCopiado(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copiado]);

  return (
    <nav
      className="mt-10 flex flex-wrap items-center gap-2 border-t border-[#ddd2b8] pt-4"
      aria-label={`Compartilhar: ${titulo}`}
    >
      <span className="mr-1 text-[12px] font-bold uppercase tracking-[0.14em] text-[#0d1b2a]">
        Compartilhar
      </span>
      <a
        href={whatsapp}
        target="_blank"
        rel="noreferrer"
        className={icone}
        aria-label="Compartilhar no WhatsApp"
        title="WhatsApp"
      >
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
          className="h-[19px] w-[19px]"
        >
          <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5.1-1.3A10 10 0 1 0 12 2Zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.4 1.8 2.2 1.2 1.1 2.3 1.5 2.6 1.6.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.2Z" />
        </svg>
      </a>
      <a
        href={facebook}
        target="_blank"
        rel="noreferrer"
        className={icone}
        aria-label="Compartilhar no Facebook"
        title="Facebook"
      >
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
          className="h-[19px] w-[19px]"
        >
          <path d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.7c0-.9.3-1.6 1.7-1.6h1.5V4.2c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.7H7.8V14h2.7v8h3Z" />
        </svg>
      </a>
      <a
        href={x}
        target="_blank"
        rel="noreferrer"
        className={icone}
        aria-label="Compartilhar no X"
        title="X"
      >
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
          className="h-[18px] w-[18px]"
        >
          <path d="M17.8 3h3l-6.7 7.7L22 21h-6.2l-4.8-6.3L5.4 21h-3l7.2-8.2L2 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.1h1.7L7.4 4.8H5.6l11.1 14.3Z" />
        </svg>
      </a>
      <a href={email} className={icone} aria-label="Compartilhar por e-mail" title="E-mail">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="h-[19px] w-[19px]"
        >
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3 7 9 6 9-6" />
        </svg>
      </a>
      <button
        type="button"
        className={`${icone} ${copiado ? 'border-[#c9a227] bg-[#c9a227] text-[#0d1b2a] hover:border-[#c9a227] hover:bg-[#c9a227] hover:text-[#0d1b2a]' : ''}`}
        aria-label={copiado ? 'Link copiado' : 'Copiar link'}
        title={copiado ? 'Link copiado' : 'Copiar link'}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopiado(true);
          } catch {
            setCopiado(false);
          }
        }}
      >
        {copiado ? (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="h-[19px] w-[19px]"
          >
            <path d="M20 6 9 17l-5-5" />
          </svg>
        ) : (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="h-[19px] w-[19px]"
          >
            <path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" />
            <path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
          </svg>
        )}
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {copiado ? 'Link copiado' : ''}
      </span>
    </nav>
  );
}

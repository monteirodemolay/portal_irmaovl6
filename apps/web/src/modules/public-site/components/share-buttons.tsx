'use client';

import { useState } from 'react';

/**
 * Compartilhar a página: WhatsApp, Facebook e copiar o link. No celular,
 * usa o compartilhamento do próprio aparelho quando existe.
 */
export function ShareButtons({ titulo, path }: { titulo: string; path: string }) {
  const [copiado, setCopiado] = useState(false);
  const url = () =>
    typeof window === 'undefined' ? path : new URL(path, window.location.origin).toString();

  async function copiar() {
    try {
      await navigator.clipboard.writeText(url());
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2500);
    } catch {
      setCopiado(false);
    }
  }

  function abrir(destino: 'whatsapp' | 'facebook') {
    const link = url();
    if (
      destino === 'whatsapp' &&
      typeof navigator !== 'undefined' &&
      'share' in navigator &&
      window.matchMedia('(max-width: 760px)').matches
    ) {
      navigator.share({ title: titulo, url: link }).catch(() => undefined);
      return;
    }
    const href =
      destino === 'whatsapp'
        ? `https://wa.me/?text=${encodeURIComponent(`${titulo} ${link}`)}`
        : `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(link)}`;
    window.open(href, '_blank', 'noopener');
  }

  return (
    <div className="share">
      <span>COMPARTILHAR</span>
      <button type="button" onClick={() => abrir('whatsapp')}>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M21 12a9 9 0 0 1-13.5 7.8L3 21l1.3-4.4A9 9 0 1 1 21 12z" />
        </svg>
        WhatsApp
      </button>
      <button type="button" onClick={() => abrir('facebook')}>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M15 3h-3a4 4 0 0 0-4 4v3H5v4h3v7h4v-7h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
        </svg>
        Facebook
      </button>
      <button type="button" onClick={copiar} aria-live="polite">
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" />
          <path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" />
        </svg>
        {copiado ? 'Link copiado' : 'Copiar link'}
      </button>
    </div>
  );
}

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const MENU = [
  { href: '/inicio', label: 'Início', match: ['/inicio'] },
  { href: '/inicio/gestoes#gestao-vigente', label: 'Gestão 26/27', match: ['/inicio/gestoes'] },
  { href: '/inicio/a-maconaria', label: 'A Maçonaria', match: ['/inicio/a-maconaria'] },
  { href: '/inicio/historia', label: 'História', match: ['/inicio/historia'] },
  { href: '/inicio/gestoes#ex-veneraveis', label: 'Ex-Veneráveis', match: [] },
  { href: '/inicio/noticias', label: 'Notícias', match: ['/inicio/noticias'] },
  {
    href: '/inicio/palavra-do-veneravel',
    label: 'Palavra do Venerável',
    match: ['/inicio/palavra-do-veneravel'],
  },
  { href: '/inicio/linha-do-tempo', label: 'Linha do Tempo', match: ['/inicio/linha-do-tempo'] },
  { href: '/inicio/contato', label: 'Contato', match: ['/inicio/contato'] },
  { href: '/login', label: 'Portal Irmão VL6', match: ['/login'] },
] as const;

/**
 * Menu lateral da página pública, no mesmo padrão do vl6.com.br atual:
 * hambúrguer no topo e lista centralizada em caixa alta sobre fundo cinza.
 */
export function PublicMenu() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-label="Abrir menu"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-white/35 text-white transition hover:bg-white/10"
      >
        <span className="flex flex-col gap-[5px]" aria-hidden="true">
          <span className="block h-[2px] w-5 bg-current" />
          <span className="block h-[2px] w-5 bg-current" />
          <span className="block h-[2px] w-5 bg-current" />
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menu do Portal VL6"
          className="fixed inset-0 z-50 overflow-y-auto bg-[#555555] text-white"
        >
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={() => setOpen(false)}
            className="absolute left-4 top-4 flex h-12 w-12 items-center justify-center text-5xl font-light leading-none text-white"
          >
            ×
          </button>
          <nav
            aria-label="Página pública"
            className="mx-auto flex min-h-full w-full max-w-xl flex-col items-center justify-center gap-5 px-6 py-20 text-center sm:gap-6"
          >
            {MENU.map((item) => {
              const active = item.match.some(
                (path) => pathname === path || pathname.startsWith(`${path}/`),
              );
              const isPortal = item.href === '/login';
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={active ? 'page' : undefined}
                  className={`max-w-full break-words text-[clamp(1.45rem,7vw,2.35rem)] font-extrabold uppercase leading-tight tracking-wide transition hover:text-[#d8b36a] ${
                    active ? 'text-[#bd8d96]' : 'text-white'
                  }`}
                >
                  {isPortal ? (
                    <>
                      <span className="border-b-[3px] border-[#d8a33d] pb-1">Portal</span> Irmão
                      VL6
                    </>
                  ) : (
                    item.label
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </>
  );
}

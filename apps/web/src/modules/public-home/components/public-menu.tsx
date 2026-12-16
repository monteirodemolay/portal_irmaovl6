'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

export const PUBLIC_MENU = [
  { href: '/inicio', label: 'Início' },
  { href: '/inicio/gestoes', label: 'Gestão 26/27' },
  { href: '/inicio/a-maconaria', label: 'A Maçonaria' },
  { href: '/inicio/historia', label: 'História' },
  { href: '/inicio/ex-veneraveis', label: 'Ex-Veneráveis' },
  { href: '/inicio/noticias', label: 'Notícias' },
  { href: '/inicio/palavra-do-veneravel', label: 'Palavra do Venerável' },
  { href: '/inicio/linha-do-tempo', label: 'Linha do Tempo' },
  { href: '/inicio/contato', label: 'Contato' },
] as const;

/**
 * Menu lateral igual ao do vl6.com.br: botão hambúrguer no topo à
 * esquerda abre a tela cinza-escura com os itens grandes centralizados,
 * o item atual em destaque e "Portal Irmão VL6" com sublinhado dourado.
 */
export function PublicMenu() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-label="Abrir menu"
        aria-expanded={open}
        aria-controls="menu-publico"
        onClick={() => setOpen(true)}
        className="flex h-12 w-12 shrink-0 flex-col items-center justify-center gap-[7px] rounded-[4px] border border-white/50 bg-white/10 sm:h-14 sm:w-14"
      >
        <span className="block h-[2px] w-7 bg-white" />
        <span className="block h-[2px] w-7 bg-white" />
        <span className="block h-[2px] w-7 bg-white" />
      </button>

      {open && (
        <div
          id="menu-publico"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[#535151] text-[#dcdcdc]"
          style={{ fontFamily: 'var(--font-publico-sans), Raleway, sans-serif' }}
        >
          <div className="px-6 pt-6 sm:px-10">
            <button
              type="button"
              aria-label="Fechar menu"
              onClick={() => setOpen(false)}
              className="flex h-11 w-11 items-center justify-center text-white"
            >
              <svg viewBox="0 0 24 24" className="h-8 w-8" aria-hidden="true">
                <path d="M4 4l16 16M20 4L4 20" stroke="currentColor" strokeWidth="2.2" />
              </svg>
            </button>
          </div>
          <nav
            aria-label="Páginas do site"
            className="flex flex-1 flex-col items-center justify-center gap-7 px-6 py-10 text-center sm:gap-8"
          >
            {PUBLIC_MENU.map((item) => {
              const active =
                item.href === '/inicio' ? pathname === '/inicio' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`max-w-full truncate text-[24px] font-bold uppercase leading-tight tracking-wide sm:text-4xl ${
                    active ? 'text-[#a3797d]' : 'hover:text-white'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <Link
              href="/login"
              className="mt-1 text-[22px] font-bold uppercase leading-tight tracking-wide text-white sm:text-3xl"
            >
              <span className="border-b-[3px] border-[#f0a030] pb-0.5">Portal</span> Irmão VL6
            </Link>
          </nav>
        </div>
      )}
    </>
  );
}

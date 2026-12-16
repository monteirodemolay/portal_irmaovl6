'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

// Menu de 9 itens do modelo, na mesma ordem. Gestão aponta para a página
// singular da Gestão vigente; as Gestões anteriores continuam em
// /inicio/gestoes, ligadas da página da Gestão e do rodapé.
export const PUBLIC_MENU = [
  { href: '/inicio', label: 'Início' },
  { href: '/inicio/gestao', label: 'Gestão 26/27' },
  { href: '/inicio/a-maconaria', label: 'A Maçonaria' },
  { href: '/inicio/historia', label: 'História' },
  { href: '/inicio/ex-veneraveis', label: 'Ex-Veneráveis' },
  { href: '/inicio/noticias', label: 'Notícias' },
  { href: '/inicio/palavra-do-veneravel', label: 'Palavra do Venerável' },
  { href: '/inicio/linha-do-tempo', label: 'Linha do Tempo' },
  { href: '/inicio/contato', label: 'Contato' },
] as const;

function isActive(pathname: string, href: string): boolean {
  if (href === '/inicio') return pathname === '/inicio';
  if (href === '/inicio/gestao') {
    return pathname.startsWith('/inicio/gestao') || pathname.startsWith('/inicio/gestoes');
  }
  return pathname.startsWith(href);
}

/** Navegação do topo no modelo: itens em linha no computador e painel
 * suspenso creme no celular (container query de 1080px no CSS de /inicio).
 * O Portal do Irmão continua acessível no celular, dentro do painel. */
export function PublicMenu() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname() ?? '/inicio';

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <nav
        id="menu-publico"
        aria-label="Páginas do site"
        className={`vl6-nav${open ? ' open' : ''}`}
      >
        {PUBLIC_MENU.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              onClick={() => setOpen(false)}
            >
              {item.label}
            </Link>
          );
        })}
        <Link href="/login" onClick={() => setOpen(false)} style={{ color: '#9a7424', fontWeight: 800 }}>
          Portal do Irmão
        </Link>
      </nav>
      <button
        type="button"
        className="vl6-burger"
        aria-label={open ? 'Fechar menu' : 'Abrir menu'}
        aria-expanded={open}
        aria-controls="menu-publico"
        onClick={() => setOpen((value) => !value)}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
    </>
  );
}

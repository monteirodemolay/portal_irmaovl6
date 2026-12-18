'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

export interface SiteMenuItem {
  href: string;
  label: string;
}

/** Menu do topo: linha no computador, gaveta com ☰ no celular. */
export function SiteMenu({ itens }: { itens: SiteMenuItem[] }) {
  const pathname = usePathname() ?? '';
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  const ativo = (href: string) =>
    href === '/inicio'
      ? pathname === '/inicio'
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <nav id="site-menu" className={open ? 'nav open' : 'nav'} aria-label="Menu principal">
        {itens.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={ativo(item.href) ? 'page' : undefined}
          >
            {item.label}
          </Link>
        ))}
        <Link href="/login" className="portal-m">
          Portal do Irmão
        </Link>
      </nav>
      <button
        type="button"
        className="burger"
        aria-controls="site-menu"
        aria-expanded={open}
        aria-label={open ? 'Fechar menu' : 'Abrir menu'}
        onClick={() => setOpen((v) => !v)}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
    </>
  );
}

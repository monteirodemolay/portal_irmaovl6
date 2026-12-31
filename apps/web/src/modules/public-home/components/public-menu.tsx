'use client';

import Link from '@/components/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, type ReactNode } from 'react';
import { PUBLIC_MENU } from '../lib/public-menu-itens';

function isActive(pathname: string, href: string): boolean {
  if (href === '/inicio') return pathname === '/inicio';
  if (href === '/inicio/gestoes') {
    return /^(\/inicio)?\/(gestao|gestoes|ex-veneraveis)(\/|$)/.test(pathname);
  }
  return pathname.startsWith(href);
}

/** Navegação unificada: itens com título e subtítulo em grade no
 * computador e painel suspenso creme no celular (container query de
 * 1080px no CSS de /inicio). O Portal do Irmão continua acessível no
 * celular, dentro do painel. */
export function PublicMenu({
  aberto,
  aoMudar,
  aoAbrirPortal,
  extra,
}: {
  /** Quem abre e fecha é o topo: menu e busca nunca ficam abertos juntos. */
  aberto: boolean;
  aoMudar: (aberto: boolean) => void;
  /** Sem login, o item Portal do Irmão abre o login em pop-up. */
  aoAbrirPortal?: () => void;
  /**
   * Site único (20/12/2026, ajuste de Luís): com login o menu é o mesmo
   * do site, item por item, e só acrescenta ao final o que o Irmão tem
   * no Portal. `extra` entra no lugar do item Portal do Irmão.
   */
  extra?: ReactNode;
}) {
  const pathname = usePathname() ?? '/inicio';
  const navRef = useRef<HTMLElement>(null);

  // Nas telas da Gestão o menu é o mesmo e abre já no grupo Gestão, que
  // fica no fim da lista; basta rolar para cima para ver o resto.
  useEffect(() => {
    const nav = navRef.current;
    if (!aberto || !nav) return;
    const grupo = /^\/(admin|plataforma)(\/|$)/.test(pathname)
      ? nav.querySelector<HTMLElement>('[data-grupo="gestao"]')
      : null;
    nav.scrollTop = grupo && !pathname.startsWith('/admin/novo/teste-irmao') ? grupo.offsetTop : 0;
  }, [aberto, pathname]);

  return (
    <>
      <nav
        id="menu-publico"
        ref={navRef}
        aria-label="Páginas do site"
        className={aberto ? 'vl6-nav open' : 'vl6-nav'}
      >
        {PUBLIC_MENU.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link key={item.href} href={item.href} aria-current={active ? 'page' : undefined}>
              <span className="vl6-nav-titulo">{item.label}</span>
              <span className="vl6-nav-sub">{item.sub}</span>
            </Link>
          );
        })}
        {extra ?? (
          <button
            type="button"
            onClick={() => {
              aoMudar(false);
              aoAbrirPortal?.();
            }}
            className="min-w-0 rounded-[10px] px-[9px] py-[7px] text-left hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a]"
            style={{
              border: 0,
              background: 'transparent',
              cursor: 'pointer',
              fontFamily: 'inherit',
            }}
          >
            <span className="vl6-nav-titulo" style={{ color: '#9a7424' }}>
              Portal do Irmão
            </span>
            <span className="vl6-nav-sub">Área fechada do Irmão</span>
          </button>
        )}
      </nav>
      <button
        type="button"
        className="vl6-burger"
        aria-label={aberto ? 'Fechar menu' : 'Abrir menu'}
        aria-expanded={aberto}
        aria-controls="menu-publico"
        onClick={() => aoMudar(!aberto)}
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
          {aberto ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
        <span className="vl6-burger-texto" aria-hidden="true">
          {aberto ? 'Fechar' : 'Menu'}
        </span>
      </button>
    </>
  );
}

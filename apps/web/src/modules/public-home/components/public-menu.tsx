'use client';

import Link from '@/components/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { PORTAL_LOGIN_HREF } from '@/lib/auth/portal-routes';

// Menu unificado do site público: cada item com título e subtítulo,
// cobrindo todas as telas públicas existentes, sem faltar nenhuma.
// Gestões reúne a vigente e as anteriores em um só item;
// Palavra reúne a atual e as passadas; História vem acompanhada da
// Linha do Tempo e dos ex-Veneráveis.
export const PUBLIC_MENU = [
  { href: '/inicio', label: 'Início', sub: 'A Verdadeira Luz' },
  { href: '/inicio/gestoes', label: 'Gestões', sub: 'Atual e anteriores' },
  { href: '/inicio/palavra-do-veneravel', label: 'Palavra do Venerável', sub: 'Atual e passadas' },
  { href: '/inicio/historia', label: 'História', sub: 'Desde 1947' },
  { href: '/inicio/linha-do-tempo', label: 'Linha do Tempo', sub: 'Marcos da Oficina' },
  { href: '/inicio/ex-veneraveis', label: 'Ex-Veneráveis', sub: 'Quem conduziu a Loja' },
  { href: '/inicio/a-maconaria', label: 'A Maçonaria', sub: 'Tradição e valores' },
  { href: '/inicio/noticias', label: 'Notícias', sub: 'Acontece na Loja' },
  { href: '/inicio/publicacoes', label: 'Produções dos Irmãos', sub: 'Textos e obras' },
  { href: '/inicio/paramaconicas', label: 'Paramaçônicas', sub: 'Família Verdadeira Luz' },
  { href: '/inicio/contato', label: 'Contato', sub: 'Fale com a Loja' },
] as const;

function isActive(pathname: string, href: string): boolean {
  if (href === '/inicio') return pathname === '/inicio';
  if (href === '/inicio/gestoes') return pathname.startsWith('/inicio/gestao');
  return pathname.startsWith(href);
}

/** Navegação unificada: itens com título e subtítulo em grade no
 * computador e painel suspenso creme no celular (container query de
 * 1080px no CSS de /inicio). O Portal do Irmão continua acessível no
 * celular, dentro do painel. */
export function PublicMenu({
  onPortalClick,
  portalSub = 'Área fechada do Irmão',
  portalAberto,
  extra,
}: {
  onPortalClick?: () => void;
  /** Subtítulo do item Portal do Irmão (com login: áreas exclusivas). */
  portalSub?: string;
  /** Com login, o item Portal do Irmão abre o painel das áreas exclusivas. */
  portalAberto?: boolean;
  /**
   * Site único (20/12/2026, ajuste de Luís): com login o menu é o mesmo
   * do site, item por item, e só acrescenta ao final o que o Irmão tem
   * no Portal. `extra` entra no lugar do item Portal do Irmão.
   */
  extra?: ReactNode;
} = {}) {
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
        className={open ? 'vl6-nav open' : 'vl6-nav'}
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
              <span className="vl6-nav-titulo">{item.label}</span>
              <span className="vl6-nav-sub">{item.sub}</span>
            </Link>
          );
        })}
        {extra ? (
          extra
        ) : onPortalClick ? (
          <button
            type="button"
            aria-expanded={portalAberto}
            onClick={() => {
              setOpen(false);
              onPortalClick();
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
            <span className="vl6-nav-sub">{portalSub}</span>
          </button>
        ) : (
          <Link href={PORTAL_LOGIN_HREF} onClick={() => setOpen(false)}>
            <span className="vl6-nav-titulo" style={{ color: '#9a7424' }}>
              Portal do Irmão
            </span>
            <span className="vl6-nav-sub">Área fechada do Irmão</span>
          </Link>
        )}
      </nav>
      <button
        type="button"
        className="vl6-burger"
        aria-label={open ? 'Fechar menu' : 'Abrir menu'}
        aria-expanded={open}
        aria-controls="menu-publico"
        onClick={() => setOpen((value) => !value)}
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
        <span className="vl6-burger-texto" aria-hidden="true">
          {open ? 'Fechar' : 'Menu'}
        </span>
      </button>
    </>
  );
}

'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

const NAV = [
  { href: '#topo', titulo: 'Início', sub: 'O que você quer fazer?' },
  {
    href: '#vinculos-memoria',
    titulo: 'Irmão',
    sub: 'Perfil, vínculos e memória',
  },
  { href: '#evento', titulo: 'Evento', sub: 'Registrar e publicar' },
  {
    href: '#portal-fechado',
    titulo: 'Portal',
    sub: 'Agenda, Biblioteca e cartas',
  },
  { href: '#tarefas', titulo: 'Gestão', sub: 'Tarefas por verbo' },
  {
    href: '/palavra-do-veneravel/publicar',
    titulo: 'Palavra',
    sub: 'Publicar a Palavra',
  },
] as const;

type NavHref = (typeof NAV)[number]['href'];

// Opção 1 aprovada por Luís: menu nasce fechado, não acompanha a rolagem e
// abre em painel temporário logo abaixo do topo enxuto da Loja.
export function MenuGestao() {
  const [aberto, setAberto] = useState(false);
  const [atual, setAtual] = useState<NavHref>('#topo');
  const raizRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sincronizarHash = () => {
      const item = NAV.find((navItem) => navItem.href === window.location.hash);
      if (item) setAtual(item.href);
    };
    sincronizarHash();
    window.addEventListener('hashchange', sincronizarHash);
    return () => window.removeEventListener('hashchange', sincronizarHash);
  }, []);

  useEffect(() => {
    if (!aberto) return;

    const fecharAoTocarFora = (event: PointerEvent) => {
      if (!raizRef.current?.contains(event.target as Node)) setAberto(false);
    };
    const fecharComEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAberto(false);
    };

    document.addEventListener('pointerdown', fecharAoTocarFora);
    document.addEventListener('keydown', fecharComEsc);
    return () => {
      document.removeEventListener('pointerdown', fecharAoTocarFora);
      document.removeEventListener('keydown', fecharComEsc);
    };
  }, [aberto]);

  const itemAtual = NAV.find((item) => item.href === atual) ?? NAV[0];

  return (
    <div ref={raizRef} className="contents">
      <div className="flex shrink-0 items-center gap-2">
        <a
          href="https://www.vl6.com.br/"
          target="_blank"
          rel="noreferrer"
          className="vl6-portal-btn hidden min-[760px]:inline-flex"
        >
          Site VL6
        </a>
        <button
          type="button"
          aria-expanded={aberto}
          aria-controls="menu-gestao-vl6"
          onClick={() => setAberto((valor) => !valor)}
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#c9b77d] bg-white px-4 font-extrabold text-[#0b1f3a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a]"
        >
          <svg
            width="19"
            height="19"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            aria-hidden="true"
            className="text-[#b58a2a]"
          >
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
          Menu
        </button>
      </div>

      {aberto ? (
        <nav
          id="menu-gestao-vl6"
          aria-label="Gestão VL6"
          className="order-3 w-full min-w-0 rounded-3xl border border-[#e2d5b5] bg-[#fffdf7] p-3 shadow-[0_14px_34px_rgba(16,36,63,0.12)]"
          style={{ flexBasis: '100%' }}
        >
          <div className="grid grid-cols-2 gap-2 min-[760px]:grid-cols-3">
            {NAV.map((item) => {
              const ativo = item.href === atual;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={ativo ? 'page' : undefined}
                  onClick={() => {
                    setAtual(item.href);
                    setAberto(false);
                  }}
                  className={
                    ativo
                      ? 'flex min-h-[72px] min-w-0 flex-col justify-center rounded-2xl border border-[#10243f] bg-[#10243f] px-3 py-3 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a]'
                      : 'flex min-h-[72px] min-w-0 flex-col justify-center rounded-2xl border border-[#e7ddc4] bg-white px-3 py-3 text-[#10243f] hover:bg-[#f7f1df] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a]'
                  }
                >
                  <span className="block text-[17px] font-extrabold leading-tight">
                    {item.titulo}
                  </span>
                  <span
                    className={
                      ativo
                        ? 'mt-1 block text-[13px] font-semibold leading-snug text-[#dbe4f2]'
                        : 'mt-1 block text-[13px] font-semibold leading-snug text-[#5b687d]'
                    }
                  >
                    {item.sub}
                  </span>
                </Link>
              );
            })}
          </div>
        </nav>
      ) : null}

      <p
        className="order-4 m-0 flex w-full min-w-0 items-center gap-2 pt-1 text-sm text-[#5b687d]"
        style={{ flexBasis: '100%' }}
      >
        <span>Você está em</span>
        <strong className="rounded-full bg-[#10243f] px-2.5 py-1 text-xs font-extrabold text-white">
          {itemAtual.titulo}
        </strong>
      </p>
    </div>
  );
}

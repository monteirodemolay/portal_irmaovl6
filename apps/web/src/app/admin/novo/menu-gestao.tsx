'use client';

import Link from '@/components/link';
import { useEffect, useRef, useState } from 'react';

export interface ItemMenuGestao {
  href: string;
  titulo: string;
  sub: string;
}

// Menu da Gestão VL6 no padrão do Site Novo: nasce fechado, não acompanha
// a rolagem, hambúrguer quadrado à direita e painel abaixo do topo. Os
// itens (Hoje, as áreas liberadas e a Palavra) chegam já filtrados pela
// permissão da sessão, decidida no servidor.
export function MenuGestao({ itens, atual }: { itens: ItemMenuGestao[]; atual: string | null }) {
  const [aberto, setAberto] = useState(false);
  const raizRef = useRef<HTMLDivElement>(null);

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
          aria-label={aberto ? 'Fechar menu' : 'Abrir menu'}
          className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] border border-[#e7dfca] bg-white text-[#0b1f3a] shadow-[0_2px_10px_rgba(16,36,63,0.06)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a]"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            {aberto ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </div>

      {aberto ? (
        <nav
          id="menu-gestao-vl6"
          aria-label="Gestão VL6"
          className="order-3 w-full min-w-0 rounded-3xl border border-[#e2d5b5] bg-[#fffdf7] p-3 shadow-[0_14px_34px_rgba(16,36,63,0.12)]"
          style={{ flexBasis: '100%' }}
        >
          <ul className="m-0 grid list-none gap-2 p-0 [grid-template-columns:repeat(2,minmax(0,1fr))] min-[760px]:[grid-template-columns:repeat(3,minmax(0,1fr))]">
            {itens.map((item) => {
              const ativo = item.href === atual;
              return (
                <li key={item.href} className="min-w-0">
                  <Link
                    href={item.href}
                    aria-current={ativo ? 'page' : undefined}
                    onClick={() => setAberto(false)}
                    className={
                      ativo
                        ? 'flex h-full min-h-[72px] min-w-0 flex-col justify-center rounded-2xl border border-[#10243f] bg-[#10243f] px-3 py-3 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a]'
                        : 'flex h-full min-h-[72px] min-w-0 flex-col justify-center rounded-2xl border border-[#e7ddc4] bg-white px-3 py-3 text-[#10243f] hover:bg-[#f7f1df] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a]'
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
                </li>
              );
            })}
            <li className="min-w-0 min-[760px]:hidden">
              <a
                href="https://www.vl6.com.br/"
                className="flex h-full min-h-[72px] min-w-0 flex-col justify-center rounded-2xl border border-[#e7ddc4] bg-white px-3 py-3 text-[#10243f] hover:bg-[#f7f1df] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a]"
              >
                <span className="block text-[17px] font-extrabold leading-tight">Site VL6</span>
                <span className="mt-1 block text-[13px] font-semibold leading-snug text-[#5b687d]">
                  Abrir o site público
                </span>
              </a>
            </li>
          </ul>
        </nav>
      ) : null}
    </div>
  );
}

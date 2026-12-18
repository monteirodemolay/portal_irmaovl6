'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

const NAV = [
  { href: '/admin/novo#topo', titulo: 'Início', sub: 'O que você quer fazer?' },
  {
    href: '/admin/novo#vinculos-memoria',
    titulo: 'Irmão',
    sub: 'Perfil, vínculos e memória',
  },
  { href: '/admin/novo#evento', titulo: 'Evento', sub: 'Registrar e publicar' },
  {
    href: '/admin/novo#portal-fechado',
    titulo: 'Portal',
    sub: 'Agenda, Biblioteca e cartas',
  },
  { href: '/admin/novo/administracao', titulo: 'Administração', sub: 'Fila e tarefas' },
  { href: '/admin/novo#tarefas', titulo: 'Gestão', sub: 'Tarefas por verbo' },
  {
    href: '/palavra-do-veneravel/publicar',
    titulo: 'Palavra',
    sub: 'Publicar a Palavra',
  },
] as const;

type NavHref = (typeof NAV)[number]['href'];

// Administração geral e publicar a Palavra só aparecem com a permissão de
// cada uma, decidida no servidor: Bibliotecário e papel customizado com
// uma escrita qualquer não veem a Administração por este menu.
const HREF_ADMINISTRACAO: NavHref = '/admin/novo/administracao';
const HREF_PALAVRA: NavHref = '/palavra-do-veneravel/publicar';

// Menu igual ao Site aprovado por Luís: nasce fechado, não acompanha a
// rolagem, hambúrguer quadrado à direita e painel temporário abaixo do topo.
export function MenuGestao({
  podeAdministracao,
  podePublicarPalavra,
}: {
  podeAdministracao: boolean;
  podePublicarPalavra: boolean;
}) {
  const [aberto, setAberto] = useState(false);
  const itens = NAV.filter(
    (item) =>
      (item.href !== HREF_ADMINISTRACAO || podeAdministracao) &&
      (item.href !== HREF_PALAVRA || podePublicarPalavra),
  );
  const [atual, setAtual] = useState<NavHref>('/admin/novo#topo');
  const raizRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sincronizarHash = () => {
      const item = NAV.find((navItem) => navItem.href === `${window.location.pathname}${window.location.hash}`);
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
            <path d="M4 7h16M4 12h16M4 17h16" />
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
          <div className="grid gap-2 [grid-template-columns:repeat(2,minmax(0,1fr))] min-[760px]:[grid-template-columns:repeat(3,minmax(0,1fr))]">
            {itens.map((item) => {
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

    </div>
  );
}

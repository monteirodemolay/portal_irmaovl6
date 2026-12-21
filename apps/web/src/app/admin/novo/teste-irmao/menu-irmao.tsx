'use client';

import Link from '@/components/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { signOut } from 'firebase/auth';
import { firebaseAuth } from '@/lib/firebase/client';
import { SinoNotificacoes } from '@/modules/notification/components/sino-notificacoes';
import { FotoIrmao } from './foto-irmao';

export interface ItemMenuIrmao {
  href: string;
  titulo: string;
  icone: string;
  /** Grupo do menu (mock-up aprovado em 18/12/2026): A Loja, Irmãos, Estudo e memória, Trabalho. */
  grupo?: string;
}

type Painel = 'menu' | 'busca' | 'conta' | null;

const botaoTopo =
  'flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#e7dfca] bg-white text-[#0b1f3a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a] sm:h-11 sm:w-11';
const painelClasse =
  'absolute right-0 top-[calc(100%+8px)] z-50 max-h-[calc(100dvh-96px)] w-[min(20rem,calc(100vw-24px))] min-w-0 overflow-y-auto rounded-3xl border border-[#e7dfca] bg-white p-3 shadow-[0_24px_60px_rgba(11,31,58,0.22)]';
const itemClasse =
  'flex min-h-11 min-w-0 items-center rounded-2xl px-3 font-bold text-[#43536b] hover:bg-[#f7f1df] hover:text-[#0b1f3a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a]';

/**
 * Topo do Portal do Irmão com três portas distintas, sem repetição:
 * o hambúrguer é o menu principal (itens já filtrados por permissão no
 * servidor, inclusive publicar a Palavra, Gestão e Administração), a
 * lupa é busca real na Memória da Loja e na Comunidade (ambas aceitam
 * o termo em `?q=`), e a foto é só conta, Editar Perfil, privacidade
 * e Sair. Um painel aberto por vez; fecha ao escolher, ao tocar fora
 * e com Esc. Sem `details`, para não sobrepor painéis.
 */
export function MenuIrmaoTopo({
  nome,
  fotoUrl,
  itens,
  naoLidas = 0,
}: {
  nome: string;
  fotoUrl: string | null;
  itens: ItemMenuIrmao[];
  /** Notificações não lidas, mostradas no sino ao lado da foto. */
  naoLidas?: number;
}) {
  const [aberto, setAberto] = useState<Painel>(null);
  const raizRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!aberto) return;

    const fecharAoTocarFora = (event: PointerEvent) => {
      if (!raizRef.current?.contains(event.target as Node)) setAberto(null);
    };
    const fecharComEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAberto(null);
    };

    document.addEventListener('pointerdown', fecharAoTocarFora);
    document.addEventListener('keydown', fecharComEsc);
    return () => {
      document.removeEventListener('pointerdown', fecharAoTocarFora);
      document.removeEventListener('keydown', fecharComEsc);
    };
  }, [aberto]);

  const alternar = (painel: Exclude<Painel, null>) =>
    setAberto((atual) => (atual === painel ? null : painel));

  // Mesmo caminho de saída já usado no Site logado e no botão de sair
  // da Central: encerra a sessão do Portal e a do Firebase.
  async function sair() {
    setAberto(null);
    await fetch('/api/v1/auth/logout', { method: 'POST' }).catch(() => null);
    await signOut(firebaseAuth).catch(() => null);
    router.replace('/login');
    router.refresh();
  }

  return (
    <div ref={raizRef} className="relative flex shrink-0 items-center gap-2">
      <button
        type="button"
        aria-label={
          aberto === 'menu' ? 'Fechar menu do Portal do Irmão' : 'Menu do Portal do Irmão'
        }
        aria-expanded={aberto === 'menu'}
        aria-controls="menu-irmao-principal"
        onClick={() => alternar('menu')}
        className={botaoTopo}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          {aberto === 'menu' ? (
            <path d="M6 6l12 12M18 6L6 18" />
          ) : (
            <path d="M4 7h16M4 12h16M4 17h16" />
          )}
        </svg>
      </button>
      <button
        type="button"
        aria-label={aberto === 'busca' ? 'Fechar busca' : 'Buscar no Portal do Irmão'}
        aria-expanded={aberto === 'busca'}
        aria-controls="menu-irmao-busca"
        onClick={() => alternar('busca')}
        className={botaoTopo}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.8-3.8" />
        </svg>
      </button>
      <SinoNotificacoes naoLidas={naoLidas} />
      <button
        type="button"
        aria-label={`Foto e conta de ${nome}`}
        aria-expanded={aberto === 'conta'}
        aria-controls="menu-irmao-conta"
        onClick={() => alternar('conta')}
        className="flex shrink-0 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a]"
      >
        <FotoIrmao fotoUrl={fotoUrl} nome={nome} tamanho="pequena" />
      </button>

      {aberto === 'menu' ? (
        <nav id="menu-irmao-principal" aria-label="Portal do Irmão" className={painelClasse}>
          <p className="m-0 px-2 pb-2 text-sm font-extrabold text-[#0b1f3a]">Portal do Irmão</p>
          {itens.map((item, indice) => (
            <div key={item.href} className="contents">
              {item.grupo && item.grupo !== itens[indice - 1]?.grupo ? (
                <p className="m-0 mt-2 px-3 pb-1 pt-2 text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#8a6d12]">
                  {item.grupo}
                </p>
              ) : null}
              <Link href={item.href} onClick={() => setAberto(null)} className={itemClasse}>
                <span
                  aria-hidden="true"
                  className="mr-2 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f7f1df] text-sm font-extrabold text-[#8a6d12]"
                >
                  {item.icone}
                </span>
                <span className="min-w-0">{item.titulo}</span>
              </Link>
            </div>
          ))}
          <a
            href="https://www.vl6.com.br/"
            target="_blank"
            rel="noreferrer"
            onClick={() => setAberto(null)}
            className={itemClasse}
          >
            <span
              aria-hidden="true"
              className="mr-2 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f7f1df] text-sm font-extrabold text-[#8a6d12]"
            >
              ⌂
            </span>
            <span className="min-w-0">Visitar o Site da Loja</span>
          </a>
        </nav>
      ) : null}

      {aberto === 'busca' ? (
        <div id="menu-irmao-busca" className={painelClasse}>
          <p className="m-0 px-2 pb-1 text-sm font-extrabold text-[#0b1f3a]">Buscar</p>
          <p className="m-0 px-2 pb-3 text-sm leading-relaxed text-[#43536b]">
            Na Memória da Loja e entre os Irmãos da Comunidade.
          </p>
          <form
            method="get"
            action="/admin/novo/teste-irmao/memoria"
            onSubmit={() => setAberto(null)}
            className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2"
          >
            <input
              type="search"
              name="q"
              autoFocus
              placeholder="Pessoa, Gestão, evento, documento ou foto"
              aria-label="Termo de busca"
              className="min-h-11 w-full min-w-0 rounded-full border border-[#d8c98f] bg-white px-4 text-[15px] text-[#0b1f3a]"
            />
            <button
              type="submit"
              className="inline-flex min-h-11 min-w-0 items-center justify-center rounded-full bg-[#0b1f3a] px-4 text-sm font-extrabold text-white hover:bg-[#12294d]"
            >
              Buscar na Memória da Loja
            </button>
            <button
              type="submit"
              formAction="/admin/novo/teste-irmao/comunidade"
              className="inline-flex min-h-11 min-w-0 items-center justify-center rounded-full border border-[#d8c98f] px-4 text-sm font-extrabold text-[#0b1f3a] hover:bg-[#f7f1df]"
            >
              Buscar na Comunidade
            </button>
          </form>
        </div>
      ) : null}

      {aberto === 'conta' ? (
        <nav id="menu-irmao-conta" aria-label="Conta do Irmão" className={painelClasse}>
          <p className="m-0 px-2 text-base font-extrabold text-[#0b1f3a]">Ir. {nome}</p>
          <p className="m-0 px-2 pb-2 text-sm text-[#43536b]">Portal do Irmão</p>
          <Link
            href="/admin/novo/teste-irmao/meu-perfil"
            onClick={() => setAberto(null)}
            className={itemClasse}
          >
            Meu perfil
          </Link>
          <Link
            href="/admin/novo/teste-irmao/editar-perfil"
            onClick={() => setAberto(null)}
            className={itemClasse}
          >
            Editar perfil
          </Link>
          <Link
            href="/admin/novo/teste-irmao/conta"
            onClick={() => setAberto(null)}
            className={itemClasse}
          >
            Conta e privacidade
          </Link>
          <button type="button" onClick={sair} className={`${itemClasse} w-full text-left`}>
            Sair
          </button>
        </nav>
      ) : null}
    </div>
  );
}

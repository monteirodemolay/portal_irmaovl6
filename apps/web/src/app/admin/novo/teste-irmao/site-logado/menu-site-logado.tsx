'use client';

import Link from '@/components/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { signOut } from 'firebase/auth';
import { firebaseAuth } from '@/lib/firebase/client';
import { PUBLIC_MENU } from '@/modules/public-home/components/public-menu';

type Item = {
  href: string;
  titulo: string;
  sub: string;
  ativo?: boolean;
};

const IRMAO_ITENS: Item[] = [
  {
    href: '/admin/novo/teste-irmao',
    titulo: 'Boas-vindas',
    sub: 'Seu perfil e cards',
    ativo: true,
  },
  { href: '/admin/novo/teste-irmao/agenda', titulo: 'Agenda', sub: 'Sessões e presença' },
  { href: '/admin/novo/teste-irmao/avisos', titulo: 'Avisos', sub: 'O que pede atenção' },
  {
    href: '/admin/novo/teste-irmao/palavra-e-noticias',
    titulo: 'Palavra e Notícias',
    sub: 'Leitura do Irmão',
  },
  {
    href: '/admin/novo/teste-irmao/comunidade',
    titulo: 'Comunidade',
    sub: 'Irmãos e vínculos',
  },
  {
    href: '/business',
    titulo: 'VL6 Business',
    sub: 'Negócios, vagas e currículos',
  },
  {
    href: '/admin/novo/teste-irmao/galeria-de-honra',
    titulo: 'Galeria de Honra',
    sub: 'Honrarias e legado',
  },
  {
    href: '/admin/novo/teste-irmao/legado',
    titulo: 'Legado da Loja',
    sub: 'Famílias e padrinhos',
  },
  {
    href: '/admin/novo/teste-irmao/biblioteca',
    titulo: 'Biblioteca',
    sub: 'Livros e empréstimos',
  },
  {
    href: '/admin/novo/teste-irmao/conhecimento',
    titulo: 'Conhecimento',
    sub: 'Conforme o grau',
  },
  {
    href: '/admin/novo/teste-irmao/memoria',
    titulo: 'Memória da Loja',
    sub: 'Acervo e galerias',
  },
  {
    href: '/admin/novo/teste-irmao/publicacoes',
    titulo: 'Publicações',
    sub: 'Produções dos Irmãos',
  },
  { href: '/admin/novo/teste-irmao/cartas', titulo: 'Cartas', sub: 'Minhas cartas' },
  {
    href: '/admin/novo/teste-irmao/conta',
    titulo: 'Conta e privacidade',
    sub: 'Dados e autorizações',
  },
];

// Cada porta da Gestão entra só com a permissão dela, decidida no
// servidor. Administração geral é só da administração da Loja;
// Bibliotecário vê a porta própria da Biblioteca administrativa, e
// papel customizado vê apenas o trabalho que a permissão dele cobre.
export interface PermissoesGestaoSiteLogado {
  administracao: boolean;
  evento: boolean;
  publicacoes: boolean;
  cuidarIrmaos: boolean;
  guardarMemoria: boolean;
  biblioteca: boolean;
}

function itensGestaoPermitidos(permissoes: PermissoesGestaoSiteLogado): Item[] {
  return [
    ...(permissoes.administracao
      ? [{ href: '/admin/novo', titulo: 'Gestão VL6', sub: 'Hoje, áreas e atalhos' }]
      : []),
    ...(permissoes.evento
      ? [{ href: '/admin/novo/evento', titulo: 'Evento', sub: 'Registrar e publicar' }]
      : []),
    ...(permissoes.publicacoes
      ? [{ href: '/admin/publicacoes', titulo: 'Publicações', sub: 'Notícias e avisos' }]
      : []),
    ...(permissoes.cuidarIrmaos
      ? [
          {
            href: '/admin/novo/irmaos',
            titulo: 'Cuidar dos Irmãos',
            sub: 'Cadastros e vínculos',
          },
        ]
      : []),
    ...(permissoes.guardarMemoria
      ? [
          {
            href: '/admin/novo/acervo',
            titulo: 'Guardar na Memória',
            sub: 'Acervo e arquivos',
          },
        ]
      : []),
    ...(permissoes.biblioteca
      ? [
          {
            href: '/admin/acervo/biblioteca/emprestimos',
            titulo: 'Biblioteca administrativa',
            sub: 'Fila, empréstimo e catálogo',
          },
        ]
      : []),
  ];
}

function iniciais(nome: string): string {
  return (
    nome
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((parte) => parte[0])
      .join('')
      .toUpperCase() || 'VL'
  );
}

function FotoMenu({ fotoUrl, nome }: { fotoUrl: string | null; nome: string }) {
  const [falhou, setFalhou] = useState(false);

  if (!fotoUrl || falhou) {
    return (
      <span
        aria-hidden="true"
        className="font-display flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-2xl border border-[#f2cf7a]/70 bg-[#f7f1df] text-xl font-bold text-[#0b1f3a]"
      >
        {iniciais(nome)}
      </span>
    );
  }

  return (
    <img
      src={fotoUrl}
      alt=""
      referrerPolicy="no-referrer"
      onError={() => setFalhou(true)}
      className="h-[58px] w-[58px] shrink-0 rounded-2xl border border-[#f2cf7a]/70 object-cover"
    />
  );
}

function TituloSecao({ children, escuro = false }: { children: string; escuro?: boolean }) {
  return (
    <p
      className={`m-0 mb-2 flex items-center gap-3 text-[11px] font-extrabold uppercase tracking-[0.15em] ${
        escuro ? 'text-[#f2cf7a]' : 'text-[#6f6138]'
      }`}
    >
      <span className="min-w-0">{children}</span>
      <span
        aria-hidden="true"
        className={`h-px min-w-0 flex-1 ${escuro ? 'bg-white/20' : 'bg-[#e8ddc6]'}`}
      />
    </p>
  );
}

function GradeItens({
  itens,
  escuro = false,
  aoEscolher,
}: {
  itens: Item[];
  escuro?: boolean;
  aoEscolher: () => void;
}) {
  return (
    <div className="grid min-w-0 grid-cols-[repeat(2,minmax(0,1fr))] gap-2 min-[900px]:grid-cols-[repeat(4,minmax(0,1fr))]">
      {itens.map((item) => (
        <Link
          key={`${item.titulo}-${item.href}`}
          href={item.href}
          aria-current={item.ativo && escuro ? 'page' : undefined}
          onClick={aoEscolher}
          className={
            item.ativo
              ? escuro
                ? 'min-w-0 rounded-2xl bg-[#f2cf7a] px-3 py-3 text-[#0b1f3a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2cf7a]'
                : 'min-w-0 rounded-2xl bg-[#0b1f3a] px-3 py-3 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a]'
              : escuro
                ? 'min-w-0 rounded-2xl px-3 py-3 text-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2cf7a]'
                : 'min-w-0 rounded-2xl px-3 py-3 text-[#0b1f3a] hover:bg-[#f7f1e5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a]'
          }
        >
          <span className="block text-[15px] font-extrabold leading-tight [overflow-wrap:anywhere]">
            {item.titulo}
          </span>
          <span
            className={`mt-1 block text-xs font-semibold leading-snug ${
              item.ativo
                ? escuro
                  ? 'text-[#43536b]'
                  : 'text-[#dbe4f2]'
                : escuro
                  ? 'text-[#cbd7e8]'
                  : 'text-[#687386]'
            }`}
          >
            {item.sub}
          </span>
        </Link>
      ))}
    </div>
  );
}

/**
 * Camada logada aprovada em 18/12/2026, ainda no clone: um único
 * hambúrguer igual ao Site, painel fechado ao entrar e duas áreas
 * separadas dentro dele. A Loja pública vem primeiro; a Área do Irmão
 * abre abaixo, em azul-marinho. Gestão só entra com permissão, e o
 * Site público deslogado não passa por este componente.
 */
export function MenuSiteLogado({
  nome,
  grau,
  fotoUrl,
  naoLidas,
  gestao,
  podePublicarPalavra,
}: {
  nome: string;
  grau: string | null;
  fotoUrl: string | null;
  naoLidas: number;
  gestao: PermissoesGestaoSiteLogado;
  podePublicarPalavra: boolean;
}) {
  const [aberto, setAberto] = useState(false);
  const raizRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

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

  const itensIrmao = IRMAO_ITENS.map((item) =>
    item.titulo === 'Avisos'
      ? {
          ...item,
          sub:
            naoLidas > 0
              ? `${naoLidas} ${naoLidas === 1 ? 'não lido' : 'não lidos'}`
              : 'Nenhum pendente',
        }
      : item,
  );
  const itensGestao = [
    ...itensGestaoPermitidos(gestao),
    ...(podePublicarPalavra
      ? [
          {
            href: '/palavra-do-veneravel/publicar',
            titulo: 'Palavra do Venerável',
            sub: 'Publicar a Palavra',
          },
        ]
      : []),
  ];

  async function sair() {
    await fetch('/api/v1/auth/logout', { method: 'POST' }).catch(() => null);
    await signOut(firebaseAuth).catch(() => null);
    // Sair volta à mesma página clone, agora deslogada, com o login
    // em pop-up disponível no topo.
    router.replace('/admin/novo/teste-irmao/site-logado');
    router.refresh();
  }

  return (
    <div ref={raizRef} className="contents">
      <button
        type="button"
        aria-label={aberto ? 'Fechar menu' : 'Abrir menu'}
        aria-expanded={aberto}
        aria-controls="menu-site-logado"
        onClick={() => setAberto((valor) => !valor)}
        className="inline-flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-[14px] border border-[#ddd2ba] bg-[#fffdf7] text-[#0b1f3a] shadow-[0_2px_10px_rgba(16,36,63,0.06)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a]"
      >
        <svg
          width="24"
          height="24"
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

      {aberto ? (
        <nav
          id="menu-site-logado"
          aria-label="Menu do Site e da Área do Irmão"
          className="order-3 w-full min-w-0 rounded-b-3xl border border-[#e3d7bd] bg-[#fffdf7] p-3 shadow-[0_16px_30px_rgba(16,36,63,0.10)] min-[760px]:p-5"
          style={{ flexBasis: '100%' }}
        >
          <section aria-label="A Loja, área pública">
            <TituloSecao>A Loja · público</TituloSecao>
            <GradeItens
              itens={PUBLIC_MENU.map((item) => ({
                href: item.href,
                titulo: item.label,
                sub: item.sub,
                ativo: item.href === '/inicio',
              }))}
              aoEscolher={() => setAberto(false)}
            />
          </section>

          <section
            aria-label="Área do Irmão"
            className="mt-4 min-w-0 rounded-[22px] bg-[linear-gradient(145deg,#12263f,#071426)] p-3 text-white min-[760px]:p-4"
          >
            <TituloSecao escuro>Área do Irmão · logado</TituloSecao>
            <div className="grid min-w-0 grid-cols-[58px_minmax(0,1fr)] items-center gap-3 border-b border-white/15 pb-3 min-[760px]:grid-cols-[58px_minmax(0,1fr)_auto]">
              <FotoMenu fotoUrl={fotoUrl} nome={nome} />
              <div className="min-w-0">
                <strong className="font-display block text-xl font-semibold leading-tight [overflow-wrap:anywhere]">
                  Ir∴ {nome}
                </strong>
                <span className="mt-1 block text-[13px] font-semibold leading-snug text-[#dbe4f2]">
                  {[grau, 'Verdadeira Luz nº 06'].filter(Boolean).join(' · ')}
                </span>
              </div>
              <Link
                href="/admin/novo/teste-irmao/editar-perfil"
                onClick={() => setAberto(false)}
                className="col-span-2 inline-flex min-h-11 items-center justify-center rounded-full border border-[#f2cf7a]/70 px-4 font-extrabold text-[#f2cf7a] hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2cf7a] min-[760px]:col-span-1"
              >
                Editar Perfil
              </Link>
            </div>

            <div className="mt-3">
              <GradeItens itens={itensIrmao} escuro aoEscolher={() => setAberto(false)} />
            </div>

            {itensGestao.length > 0 ? (
              <div className="mt-3 border-t border-white/15 pt-3">
                <p className="m-0 mb-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#f2cf7a]">
                  Gestão VL6 · somente com permissão
                </p>
                <GradeItens itens={itensGestao} escuro aoEscolher={() => setAberto(false)} />
              </div>
            ) : null}

            <div className="mt-3 flex min-w-0 flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-3">
              <span className="min-w-0 text-[13px] font-semibold text-[#dbe4f2]">
                Conteúdo fechado nunca aparece para visitante.
              </span>
              <button
                type="button"
                onClick={sair}
                className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full border border-white/70 bg-white px-4 font-extrabold text-[#0b1f3a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f2cf7a]"
              >
                Sair
              </button>
            </div>
          </section>
        </nav>
      ) : null}
    </div>
  );
}

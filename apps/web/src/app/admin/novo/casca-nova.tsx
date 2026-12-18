import { Cormorant_Garamond, Manrope } from 'next/font/google';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { MenuIrmaoTopo, type ItemMenuIrmao } from './teste-irmao/menu-irmao';
import { MenuGestao } from './menu-gestao';
import '../../inicio/inicio.css';

// Casca nova compartilhada para os destinos internos antigos abertos a
// partir do clone do Portal do Irmão e da Administração nova (itens 8 e 9
// da verificação de 18/12/2026).
//
// Estratégia: emoldurar, sem mudar URL, sem reescrever módulo e sem tocar
// em dado ou permissão. A página antiga continua sendo a mesma, com os
// mesmos links internos, ações e gates de servidor; só a casca em volta
// (menu lateral antigo + topo antigo) é trocada pelo padrão do Site Novo,
// igual ao clone em /admin/novo/teste-irmao e à Gestão em /admin/novo.
// Como a URL não muda, link salvo, link de notificação, fila da
// Administração e segundo/terceiro clique dentro do módulo também caem
// na casca nova, sem rota duplicada.
//
// Sem a classe .vl6pub de propósito: ela traz `.vl6pub a{color:inherit}`,
// que venceria os utilitários de cor dos botões-link das telas antigas
// (texto escuro sobre fundo azul-marinho). Aqui só entram as classes
// soltas do inicio.css (vl6-header, vl6-wrap, vl6-footer) e o contêiner
// de container queries, sem regra global sobre links do conteúdo.
//
// Item 15: esta casca não usa overflow-x:clip próprio. As grades dela
// declaram minmax(0,1fr), os filhos têm min-width:0 e o conteúdo antigo
// fica em main#portal-content, que já recebe as proteções de grade do
// globals.css. O overflow-x:clip global (html/body) e o do .vl6pub
// continuam como rede de segurança das telas ainda não convertidas e do
// Site público, sem a casca nova depender deles.

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '700', '800'],
  variable: '--font-publico-sans',
  display: 'swap',
});
const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-publico-serif',
  display: 'swap',
});

const BRASAO_URL =
  'https://static.wixstatic.com/media/fda302_c9050d7319d847b5a58c309b3bd08502~mv2.webp';

const CSS_CASCA = `
.casca-nova{container-type:inline-size;container-name:site;background:#f7f4ec;color:#1b2340;font-family:var(--font-publico-sans),Manrope,system-ui,sans-serif;min-height:100vh;box-sizing:border-box}
.casca-nova .font-display{font-family:var(--font-publico-serif),'Cormorant Garamond',serif}
.casca-nova .vl6-wrap{box-sizing:border-box;width:100%;padding-inline:max(16px,5%)}
.casca-nova main{min-width:0;max-width:100%}
.casca-nova main>*{min-width:0;max-width:100%}
.casca-nova .casca-grade{display:grid;grid-template-columns:minmax(0,1fr);min-width:0}
.casca-nova .casca-grade>*{min-width:0}
@media print{.casca-topo,.casca-rodape{display:none!important}.casca-nova{background:#fff}.casca-nova main{max-width:none;padding:0}}
`;

/**
 * Destinos do Irmão que ganham a casca nova. É toda a área fechada do
 * Irmão (grupo (member)), porque o clone abre destinos antigos diretos
 * (evento, central de avisos, Biblioteca, Conhecimento, Memória, Cartas,
 * Conta, Meu Espaço) e também links dinâmicos de notificação, cujo alvo
 * varia. Única exceção: o palco do projetor da Cripta, tela de cerimônia
 * em tela cheia, que não é clique do clone e mantém a casca atual.
 */
export function ehDestinoIrmaoEmoldurado(pathname: string): boolean {
  return !(pathname === '/cripta-projetor' || pathname.startsWith('/cripta-projetor/'));
}

/**
 * Destinos da Administração que ganham a casca da Gestão nova. É toda a
 * Central (/admin/* fora de /admin/novo, que já tem casca própria),
 * porque a Administração nova lista fila e ferramentas de todas as áreas
 * (Irmãos, Memória, Biblioteca, Formação, Avisos, Auditoria e as demais
 * ferramentas permitidas). Única exceção: o palco do projetor da Cripta.
 * Os gates de papel e de caminho continuam no admin/layout, antes daqui.
 */
export function ehDestinoGestaoEmoldurado(pathname: string): boolean {
  if (pathname === '/admin/novo' || pathname.startsWith('/admin/novo/')) {
    return false;
  }
  return !(pathname === '/admin/cripta/projetor' || pathname.startsWith('/admin/cripta/projetor/'));
}

// Mesmo menu do clone (admin/novo/layout), para o Irmão não perceber
// troca de ambiente ao abrir um destino antigo emoldurado.
const IRMAO_NAV = [
  { href: '/admin/novo/teste-irmao', titulo: 'Boas-vindas', icone: '◎' },
  {
    href: '/admin/novo/teste-irmao/site-logado',
    titulo: 'Site logado',
    icone: '⌂',
  },
  { href: '/admin/novo/teste-irmao/agenda', titulo: 'Agenda', icone: '◷' },
  { href: '/admin/novo/teste-irmao/avisos', titulo: 'Avisos', icone: '♪' },
  {
    href: '/admin/novo/teste-irmao/palavra-e-noticias',
    titulo: 'Palavra e Notícias',
    icone: '✎',
  },
  {
    href: '/admin/novo/teste-irmao/comunidade',
    titulo: 'Comunidade',
    icone: '⚭',
  },
  { href: '/business', titulo: 'VL6 Business', icone: '▣' },
  {
    href: '/admin/novo/teste-irmao/galeria-de-honra',
    titulo: 'Galeria de Honra',
    icone: '✦',
  },
  {
    href: '/admin/novo/teste-irmao/conta',
    titulo: 'Conta e privacidade',
    icone: '⚿',
  },
  {
    href: '/admin/novo/teste-irmao/biblioteca',
    titulo: 'Biblioteca',
    icone: '▤',
  },
  {
    href: '/admin/novo/teste-irmao/memoria',
    titulo: 'Memória da Loja',
    icone: '♡',
  },
  {
    href: '/admin/novo/teste-irmao/conhecimento',
    titulo: 'Conhecimento',
    icone: '▤',
  },
  {
    href: '/admin/novo/teste-irmao/cartas',
    titulo: 'Minhas cartas',
    icone: '✉',
  },
] as const;

export function CascaIrmaoNovo({
  nomeIrmao,
  fotoUrl,
  ehAdmin,
  podePublicarPalavra,
  extras,
  children,
}: {
  nomeIrmao: string;
  fotoUrl: string | null;
  ehAdmin: boolean;
  /** Mesma permissão do Site logado: sem ela, a porta de publicar não aparece. */
  podePublicarPalavra: boolean;
  /**
   * Destinos que só existiam na lateral antiga e continuam alcançáveis,
   * já filtrados por permissão por quem chama (member/layout).
   */
  extras: { href: string; titulo: string }[];
  children: ReactNode;
}) {
  return (
    <div className={`casca-nova ${manrope.variable} ${cormorant.variable}`}>
      <style>{CSS_CASCA}</style>
      <a
        href="#portal-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3"
      >
        Ir para o conteúdo
      </a>
      <header id="topo" className="casca-topo border-b border-[#ece6d6] bg-[#fffdf7]/95">
        <div className="mx-auto flex min-h-14 w-full max-w-6xl items-center gap-2 px-3 py-2 sm:gap-3 sm:px-[max(16px,5%)]">
          <Link
            href="/admin/novo/teste-irmao"
            className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3"
            aria-label="Portal do Irmão, início"
          >
            <img
              src={BRASAO_URL}
              alt="Brasão da Verdadeira Luz nº 06"
              className="h-9 w-9 shrink-0 object-contain sm:h-10 sm:w-10"
            />
            <span className="min-w-0 leading-tight">
              <span className="font-display block whitespace-nowrap text-[15px] font-bold text-[#0b1f3a] min-[420px]:text-lg">
                Verdadeira Luz nº 06
              </span>
              <span className="block whitespace-nowrap text-[11px] font-bold uppercase tracking-wide text-[#8a6d12] sm:text-xs">
                Portal do Irmão
              </span>
            </span>
          </Link>
          <MenuIrmaoTopo
            nome={nomeIrmao}
            fotoUrl={fotoUrl}
            itens={
              [
                ...IRMAO_NAV,
                ...(podePublicarPalavra
                  ? [
                      {
                        href: '/palavra-do-veneravel/publicar',
                        titulo: 'Publicar a Palavra do Venerável',
                        icone: '§',
                      },
                    ]
                  : []),
                ...extras.map((item) => ({ ...item, icone: '·' })),
                ...(ehAdmin
                  ? [
                      {
                        href: '/admin/novo/administracao',
                        titulo: 'Administração VL6',
                        icone: '⚖',
                      },
                    ]
                  : []),
              ] satisfies ItemMenuIrmao[]
            }
          />
        </div>
      </header>
      <main
        id="portal-content"
        tabIndex={-1}
        className="vl6-wrap mx-auto w-full py-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:py-8"
      >
        {children}
      </main>
      <footer className="vl6-footer casca-rodape">
        <div className="vl6-wrap mx-auto flex w-full flex-wrap items-center justify-between gap-3 py-8">
          <p className="m-0">Loja Maçônica Verdadeira Luz nº 06 · Rio Verde, Goiás</p>
          <Link href="#topo" className="font-bold">
            Voltar ao topo
          </Link>
        </div>
      </footer>
    </div>
  );
}

export function CascaGestaoNova({
  podeAdministracao,
  podePublicarPalavra,
  children,
}: {
  podeAdministracao: boolean;
  podePublicarPalavra: boolean;
  children: ReactNode;
}) {
  return (
    <div className={`casca-nova ${manrope.variable} ${cormorant.variable}`}>
      <style>{`${CSS_CASCA}.casca-nova .vl6-marca-nome,.casca-nova .vl6-marca-sub{white-space:normal}`}</style>
      <a
        href="#portal-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3"
      >
        Ir para o conteúdo
      </a>
      <header id="topo" className="vl6-header casca-topo" style={{ position: 'static' }}>
        <div className="vl6-header-in">
          <Link
            href="/admin/novo"
            className="vl6-marca"
            style={{ flex: '1 1 auto', minWidth: 0 }}
            aria-label="Gestão VL6, início"
          >
            <img src={BRASAO_URL} alt="Brasão da Verdadeira Luz nº 06" />
            <span className="min-w-0">
              <span className="vl6-marca-nome">Verdadeira Luz nº 06</span>
              <span className="vl6-marca-sub">Portal do Irmão · Gestão VL6</span>
            </span>
          </Link>
          <MenuGestao
            podeAdministracao={podeAdministracao}
            podePublicarPalavra={podePublicarPalavra}
          />
        </div>
      </header>
      <main
        id="portal-content"
        tabIndex={-1}
        className="vl6-wrap w-full py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:py-10"
      >
        <nav aria-label="Voltar" className="mb-5 flex min-w-0 flex-wrap gap-2 print:hidden">
          <Link
            href="/admin/novo/administracao"
            className="inline-flex min-h-10 items-center rounded-full border border-[#d8c98f] bg-white/70 px-4 text-sm font-extrabold text-[#0b1f3a] hover:bg-[#f7f1df]"
          >
            ← Administração
          </Link>
          <Link
            href="/admin/novo"
            className="inline-flex min-h-10 items-center rounded-full border border-[#d8c98f] bg-white/70 px-4 text-sm font-extrabold text-[#0b1f3a] hover:bg-[#f7f1df]"
          >
            Gestão VL6
          </Link>
          <Link
            href="/admin/novo/teste-irmao"
            className="inline-flex min-h-10 items-center rounded-full border border-[#d8c98f] bg-white/70 px-4 text-sm font-extrabold text-[#0b1f3a] hover:bg-[#f7f1df]"
          >
            Portal do Irmão
          </Link>
        </nav>
        {children}
      </main>
      <footer className="vl6-footer casca-rodape">
        <div className="vl6-wrap flex flex-wrap items-center justify-between gap-3 py-8">
          <p className="m-0">Loja Maçônica Verdadeira Luz nº 06 · Rio Verde, Goiás</p>
          <Link href="#topo" className="font-bold">
            Voltar ao topo
          </Link>
        </div>
      </footer>
    </div>
  );
}

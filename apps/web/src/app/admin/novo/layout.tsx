import { Cormorant_Garamond, Manrope } from 'next/font/google';
import { podePublicarPalavraDoVeneravel } from '@/modules/content/lib/palavra-do-veneravel-access';
import { headers } from 'next/headers';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { createServerContainer } from '@vl6/infra';
import { hasPermission } from '@vl6/domain';
import { PATHNAME_HEADER } from '@/middleware';
import { requireSession } from '@/lib/auth/require-session';
import { canSeeAdministracao, canSeeGestao } from '@/lib/auth/is-admin-tier';
import { MenuIrmaoTopo, type ItemMenuIrmao } from './teste-irmao/menu-irmao';
import { MenuGestao } from './menu-gestao';
import '../../inicio/inicio.css';

// Gestão VL6 em rota paralela no padrão do Site Novo (www.vl6.com.br):
// mesmo topo limpo, margens, fontes, cartões e ritmo visual. Sem a casca
// antiga da Central de Administração e sem menu lateral sobreposto.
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

// Menu do Irmão em grupos (mock-up aprovado por Luís em 18/12/2026).
// Nenhuma tela sumiu: os atalhos para trechos da própria página deram
// lugar a Meu perfil, e Site logado segue acessível pelo endereço.
const IRMAO_NAV: ItemMenuIrmao[] = [
  { href: '/admin/novo/teste-irmao', titulo: 'Início', icone: '⌂' },
  {
    href: '/admin/novo/teste-irmao/agenda',
    titulo: 'Agenda e presença',
    icone: '◷',
    grupo: 'A Loja',
  },
  { href: '/admin/novo/teste-irmao/avisos', titulo: 'Avisos', icone: '♪', grupo: 'A Loja' },
  {
    href: '/admin/novo/teste-irmao/palavra-e-noticias',
    titulo: 'Palavra e Notícias',
    icone: '✎',
    grupo: 'A Loja',
  },
  { href: '/admin/novo/teste-irmao/comunidade', titulo: 'Comunidade', icone: '⚭', grupo: 'Irmãos' },
  { href: '/business', titulo: 'VL6 Business', icone: '▣', grupo: 'Irmãos' },
  {
    href: '/admin/novo/teste-irmao/galeria-de-honra',
    titulo: 'Galeria de Honra',
    icone: '✦',
    grupo: 'Irmãos',
  },
  {
    href: '/admin/novo/teste-irmao/biblioteca',
    titulo: 'Biblioteca',
    icone: '▤',
    grupo: 'Estudo e memória',
  },
  {
    href: '/admin/novo/teste-irmao/conhecimento',
    titulo: 'Conhecimento',
    icone: '§',
    grupo: 'Estudo e memória',
  },
  {
    href: '/admin/novo/teste-irmao/memoria',
    titulo: 'Memória da Loja',
    icone: '♡',
    grupo: 'Estudo e memória',
  },
  {
    href: '/admin/novo/teste-irmao/cartas',
    titulo: 'Minhas cartas',
    icone: '✉',
    grupo: 'Estudo e memória',
  },
  {
    href: '/admin/novo/teste-irmao/meu-perfil',
    titulo: 'Meu perfil',
    icone: '◎',
    grupo: 'Minha conta',
  },
  {
    href: '/admin/novo/teste-irmao/conta',
    titulo: 'Conta e privacidade',
    icone: '⚿',
    grupo: 'Minha conta',
  },
];

// Celular primeiro: nada pode empurrar a página para fora da tela. Cartões,
// grades e textos longos encolhem e quebram dentro da margem segura.
const CSS_IRMAO = `
.gestao-novo .font-display{font-family:var(--font-publico-serif),'Cormorant Garamond',serif}
.gestao-novo{font-family:var(--font-publico-sans),Manrope,system-ui,sans-serif;overflow-x:clip;max-width:100vw}
.gestao-novo .vl6-wrap{box-sizing:border-box;width:100%;padding-inline:max(16px,5%)}
.gestao-novo main .grid>*{min-width:0;max-width:100%}
@media (max-width:767px){.gestao-novo main .grid{grid-template-columns:minmax(0,1fr)}}
.gestao-novo main,.gestao-novo main>*,.gestao-novo main section,.gestao-novo main article{min-width:0;max-width:100%}
.gestao-novo main h1,.gestao-novo main h2,.gestao-novo main p,.gestao-novo main li,.gestao-novo main strong,.gestao-novo main a{overflow-wrap:anywhere}
.gestao-novo main img{max-width:100%}
.gestao-novo main [class*="min-w-"]{min-width:0!important}
@media (max-width:640px){
  .irmao-topo>div{gap:8px;padding-inline:12px}
  .gestao-novo main{padding-inline:12px}
  .gestao-novo main>div{gap:16px}
  .gestao-novo main section:first-child{padding:20px 16px;border-radius:24px}
  .gestao-novo main h1{font-size:30px;line-height:1.12}
  .gestao-novo main h2{font-size:22px}
}
`;

export default async function GestaoNovoLayout({ children }: { children: ReactNode }) {
  const pathname = (await headers()).get(PATHNAME_HEADER) ?? '';

  // Clone da camada logada do Site: a página traz o próprio topo do
  // Site, sem a casca do Portal por cima. Com o login em pop-up, ela
  // também abre deslogada mostrando só fachada pública; sessão e
  // trava são decididas na própria página, no servidor. O Site
  // público deslogado não é tocado.
  if (pathname === '/admin/novo/teste-irmao/site-logado') {
    return (
      <div className={`vl6pub ${manrope.variable} ${cormorant.variable}`}>
        <style>{`.vl6pub .font-display{font-family:var(--font-publico-serif),'Cormorant Garamond',serif}`}</style>
        {children}
      </div>
    );
  }

  // Irmão comum: menu suprimido. Topo fino padrão Site Novo, conteúdo
  // ocupando a tela. Navegação secundária só ao tocar menu, busca ou foto.
  if (pathname === '/admin/novo/teste-irmao' || pathname.startsWith('/admin/novo/teste-irmao/')) {
    const session = await requireSession();
    const container = createServerContainer();
    const member =
      (await container.repositories.member
        .findByUserId(session.authContext.tenantId, session.user.id)
        .catch(() => null)) ??
      (await container.repositories.member
        .findByUserId(session.authContext.tenantId, session.authContext.uid)
        .catch(() => null));
    const nomeIrmao = member?.nomeCompleto ?? 'Irmão';
    // Portas de trabalho só com a permissão de cada uma: publicar a
    // Palavra pede ser o Venerável ou news:manage, a Gestão pede função de trabalho e a
    // Administração geral é só da administração da Loja. Bibliotecário
    // mantém a porta própria da Biblioteca administrativa.
    const podePalavra = await podePublicarPalavraDoVeneravel(session.authContext);
    const itensMenu: ItemMenuIrmao[] = [
      ...IRMAO_NAV,
      ...(podePalavra
        ? [
            {
              href: '/palavra-do-veneravel/publicar',
              titulo: 'Publicar a Palavra do Venerável',
              icone: '§',
              grupo: 'Trabalho',
            },
          ]
        : []),
      ...(canSeeGestao(session.role)
        ? [{ href: '/admin/novo', titulo: 'Gestão VL6', icone: '▦', grupo: 'Trabalho' }]
        : []),
      ...(canSeeAdministracao(session.role)
        ? [
            {
              href: '/admin/novo/administracao',
              titulo: 'Administração VL6',
              icone: '⚖',
              grupo: 'Trabalho',
            },
          ]
        : []),
      ...(hasPermission(session.authContext, 'libraryItem:manage')
        ? [
            {
              href: '/admin/acervo/biblioteca/emprestimos',
              titulo: 'Biblioteca administrativa',
              icone: '▤',
              grupo: 'Trabalho',
            },
          ]
        : []),
    ];
    return (
      <div className={`vl6pub gestao-novo ${manrope.variable} ${cormorant.variable}`}>
        <style>{CSS_IRMAO}</style>
        <header className="irmao-topo border-b border-[#ece6d6] bg-[#fffdf7]">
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
            <MenuIrmaoTopo nome={nomeIrmao} fotoUrl={member?.fotoUrl ?? null} itens={itensMenu} />
          </div>
        </header>
        <main id="topo" className="vl6-wrap mx-auto w-full max-w-6xl scroll-mt-6 py-5 sm:py-8">
          {children}
        </main>
        <footer className="vl6-footer">
          <div className="vl6-wrap mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 py-8">
            <p className="m-0">Loja Maçônica Verdadeira Luz nº 06 · Rio Verde, Goiás</p>
            <Link href="#topo" className="font-bold">
              Voltar ao topo
            </Link>
          </div>
        </footer>
      </div>
    );
  }

  const session = await requireSession();
  return (
    <div className={`vl6pub gestao-novo ${manrope.variable} ${cormorant.variable}`}>
      <style>{`.gestao-novo .font-display{font-family:var(--font-publico-serif),'Cormorant Garamond',serif}.gestao-novo{font-family:var(--font-publico-sans),Manrope,system-ui,sans-serif}.gestao-novo .vl6-marca-nome,.gestao-novo .vl6-marca-sub{white-space:normal}.gestao-novo .vl6-header-in,.gestao-novo .vl6-wrap{padding-inline:max(16px,5%)}`}</style>
      <header className="vl6-header" style={{ position: 'static' }}>
        <div className="vl6-header-in">
          <Link
            href="#topo"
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
            podeAdministracao={canSeeAdministracao(session.role)}
            podePublicarPalavra={await podePublicarPalavraDoVeneravel(session.authContext)}
          />
        </div>
      </header>
      <main id="topo" className="vl6-wrap scroll-mt-6 py-6 sm:py-10">
        {children}
      </main>
      <footer className="vl6-footer">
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

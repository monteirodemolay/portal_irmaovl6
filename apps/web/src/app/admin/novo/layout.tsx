import { Cormorant_Garamond, Manrope } from 'next/font/google';
import { headers } from 'next/headers';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { createServerContainer } from '@vl6/infra';
import { PATHNAME_HEADER } from '@/middleware';
import { requireSession } from '@/lib/auth/require-session';
import { isAdminTier } from '@/lib/auth/is-admin-tier';
import { FotoIrmao } from './teste-irmao/foto-irmao';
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

const NAV = [
  { href: '#topo', titulo: 'Início', sub: 'O que você quer fazer?' },
  { href: '#vinculos-memoria', titulo: 'Irmão', sub: 'Perfil, vínculos e memória' },
  { href: '#evento', titulo: 'Evento', sub: 'Registrar e publicar' },
  { href: '#portal-fechado', titulo: 'Portal', sub: 'Agenda, Biblioteca e cartas' },
  { href: '#tarefas', titulo: 'Gestão', sub: 'Tarefas por verbo' },
  { href: '/palavra-do-veneravel/publicar', titulo: 'Palavra', sub: 'Publicar a Palavra' },
] as const;

const IRMAO_NAV = [
  { href: '/admin/novo/teste-irmao', titulo: 'Boas-vindas', icone: '◎' },
  { href: '/admin/novo/teste-irmao/agenda', titulo: 'Agenda', icone: '◷' },
  { href: '/admin/novo/teste-irmao/avisos', titulo: 'Avisos', icone: '♪' },
  {
    href: '/admin/novo/teste-irmao/palavra-e-noticias',
    titulo: 'Palavra e Notícias',
    icone: '✎',
  },
  { href: '/admin/novo/teste-irmao/comunidade', titulo: 'Comunidade', icone: '⚭' },
  { href: '/admin/novo/teste-irmao/negocios', titulo: 'Negócios', icone: '▣' },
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
    href: '/admin/novo/teste-irmao#aniversariantes',
    titulo: 'Aniversariantes e comemorações',
    icone: '✦',
  },
  { href: '/admin/novo/teste-irmao#perfil', titulo: 'Meu perfil e honrarias', icone: '◎' },
  { href: '/admin/novo/teste-irmao#caminho', titulo: 'Caminho na Loja', icone: '➤' },
  { href: '/admin/novo/teste-irmao#negocios', titulo: 'Meus negócios', icone: '▣' },
  {
    href: '/admin/novo/teste-irmao#biblioteca',
    titulo: 'Biblioteca e Conhecimento',
    icone: '▤',
  },
  {
    href: '/admin/novo/teste-irmao#familia',
    titulo: 'Família, legado e memória',
    icone: '♡',
  },
  { href: '/cripta/minhas-cartas', titulo: 'Minhas cartas', icone: '✉' },
  { href: '/palavra-do-veneravel/publicar', titulo: 'Palavra do Venerável', icone: '§' },
] as const;

// Celular primeiro: nada pode empurrar a página para fora da tela. Cartões,
// grades e textos longos encolhem e quebram dentro da margem segura.
const CSS_IRMAO = `
.gestao-novo .font-display{font-family:var(--font-publico-serif),'Cormorant Garamond',serif}
.gestao-novo{font-family:var(--font-publico-sans),Manrope,system-ui,sans-serif;overflow-x:clip;max-width:100vw}
.gestao-novo .vl6-wrap{box-sizing:border-box;width:100%;padding-inline:max(16px,5%)}
.gestao-novo main .grid>*{min-width:0;max-width:100%}
@media (max-width:767px){.gestao-novo main .grid{grid-template-columns:minmax(0,1fr)}}
.irmao-topo details>summary{list-style:none;cursor:pointer}
.irmao-topo details>summary::-webkit-details-marker{display:none}
.gestao-novo main,.gestao-novo main>*,.gestao-novo main section,.gestao-novo main article{min-width:0;max-width:100%}
.gestao-novo main h1,.gestao-novo main h2,.gestao-novo main p,.gestao-novo main li,.gestao-novo main strong,.gestao-novo main a{overflow-wrap:anywhere}
.gestao-novo main img{max-width:100%}
.gestao-novo main [class*="min-w-"]{min-width:0!important}
@media (max-width:640px){
  .irmao-topo>div{gap:8px;padding-inline:12px}
  .irmao-topo summary{width:40px;height:40px}
  .gestao-novo main{padding-inline:12px}
  .gestao-novo main>div{gap:16px}
  .gestao-novo main section:first-child{padding:20px 16px;border-radius:24px}
  .gestao-novo main h1{font-size:30px;line-height:1.12}
  .gestao-novo main h2{font-size:22px}
}
`;

function MenuIrmao({
  rotulo,
  titulo,
  children,
}: {
  rotulo: string;
  titulo: string;
  children: ReactNode;
}) {
  return (
    <details className="relative shrink-0">
      <summary
        aria-label={rotulo}
        className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e7dfca] bg-white text-[#0b1f3a] sm:h-11 sm:w-11"
      >
        {children}
      </summary>
      <nav
        aria-label={titulo}
        className="absolute right-0 top-[calc(100%+8px)] w-80 max-w-[calc(100vw-24px)] rounded-3xl border border-[#e7dfca] bg-white p-3 shadow-[0_24px_60px_rgba(11,31,58,0.22)]"
      >
        <p className="m-0 px-2 pb-2 text-sm font-extrabold text-[#0b1f3a]">{titulo}</p>
        {IRMAO_NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex min-h-11 items-center rounded-2xl px-3 font-bold text-[#43536b] hover:bg-[#f7f1df] hover:text-[#0b1f3a]"
          >
            <span
              aria-hidden="true"
              className="mr-2 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f7f1df] text-sm font-extrabold text-[#8a6d12]"
            >
              {item.icone}
            </span>
            {item.titulo}
          </Link>
        ))}
      </nav>
    </details>
  );
}

export default async function GestaoNovoLayout({ children }: { children: ReactNode }) {
  const pathname = (await headers()).get(PATHNAME_HEADER) ?? '';

  // Irmão comum: menu suprimido. Topo fino padrão Site Novo, conteúdo
  // ocupando a tela. Navegação secundária só ao tocar menu, busca ou foto.
  if (
    pathname === '/admin/novo/teste-irmao' ||
    pathname.startsWith('/admin/novo/teste-irmao/')
  ) {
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
    const ehAdmin = isAdminTier(session.role);
    return (
      <div className={`vl6pub gestao-novo ${manrope.variable} ${cormorant.variable}`}>
        <style>{CSS_IRMAO}</style>
        <header className="irmao-topo sticky top-0 z-40 border-b border-[#ece6d6] bg-[#fffdf7]/95 backdrop-blur">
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
            <MenuIrmao rotulo="Menu do Portal do Irmão" titulo="Portal do Irmão">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            </MenuIrmao>
            <MenuIrmao rotulo="Buscar no Portal do Irmão" titulo="O que você quer ver?">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.8-3.8" />
              </svg>
            </MenuIrmao>
            <details className="relative shrink-0">
              <summary
                aria-label={`Foto e conta de ${nomeIrmao}`}
                className="flex items-center justify-center rounded-full"
              >
                <FotoIrmao fotoUrl={member?.fotoUrl ?? null} nome={nomeIrmao} tamanho="pequena" />
              </summary>
              <nav
                aria-label="Conta do Irmão"
                className="absolute right-0 top-[calc(100%+8px)] w-72 max-w-[calc(100vw-24px)] rounded-3xl border border-[#e7dfca] bg-white p-3 shadow-[0_24px_60px_rgba(11,31,58,0.22)]"
              >
                <p className="m-0 px-2 text-base font-extrabold text-[#0b1f3a]">Ir. {nomeIrmao}</p>
                <p className="m-0 px-2 pb-2 text-sm text-[#43536b]">Portal do Irmão · dados reais</p>
                {IRMAO_NAV.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex min-h-11 items-center rounded-2xl px-3 font-bold text-[#43536b] hover:bg-[#f7f1df] hover:text-[#0b1f3a]"
                  >
                    <span
                      aria-hidden="true"
                      className="mr-2 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f7f1df] text-sm font-extrabold text-[#8a6d12]"
                    >
                      {item.icone}
                    </span>
                    {item.titulo}
                  </Link>
                ))}
                {ehAdmin ? (
                  <Link
                    href="/admin/novo"
                    className="flex min-h-11 items-center rounded-2xl bg-[#0b1f3a] px-3 font-bold text-[#f3d98b]"
                  >
                    Administração VL6 · editar
                  </Link>
                ) : null}
                <a
                  href="https://www.vl6.com.br/"
                  target="_blank"
                  rel="noreferrer"
                  className="flex min-h-11 items-center rounded-2xl px-3 font-bold text-[#43536b] hover:bg-[#f7f1df] hover:text-[#0b1f3a]"
                >
                  Visitar Site VL6
                </a>
              </nav>
            </details>
          </div>
        </header>
        <main id="topo" className="vl6-wrap mx-auto w-full max-w-6xl scroll-mt-20 py-5 sm:py-8">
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

  return (
    <div className={`vl6pub gestao-novo ${manrope.variable} ${cormorant.variable}`}>
      <style>{`.gestao-novo .font-display{font-family:var(--font-publico-serif),'Cormorant Garamond',serif}.gestao-novo{font-family:var(--font-publico-sans),Manrope,system-ui,sans-serif}.gestao-novo .vl6-marca-nome,.gestao-novo .vl6-marca-sub{white-space:normal}.gestao-novo .vl6-header-in,.gestao-novo .vl6-wrap{padding-inline:max(16px,5%)}`}</style>
      <header className="vl6-header">
        <div className="vl6-header-in">
          <Link href="#topo" className="vl6-marca" aria-label="Gestão VL6, início">
            <img src={BRASAO_URL} alt="Brasão da Verdadeira Luz nº 06" />
            <span className="min-w-0">
              <span className="vl6-marca-nome">Verdadeira Luz nº 06</span>
              <span className="vl6-marca-sub">Portal do Irmão · Gestão VL6</span>
            </span>
          </Link>
          <a href="https://www.vl6.com.br/" target="_blank" rel="noreferrer" className="vl6-portal-btn">
            Site VL6
          </a>
          <nav
            aria-label="Gestão VL6"
            className="grid w-full grid-cols-2 gap-1 border-t border-[#ece6d6] pt-2 min-[760px]:grid-cols-3 min-[1080px]:grid-cols-6"
            style={{ order: 3, flexBasis: '100%' }}
          >
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex min-h-12 flex-col justify-center rounded-[10px] px-3 py-2 hover:bg-white"
              >
                <span className="vl6-nav-titulo">{item.titulo}</span>
                <span className="vl6-nav-sub">{item.sub}</span>
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <main id="topo" className="vl6-wrap scroll-mt-36 py-6 sm:py-10">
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

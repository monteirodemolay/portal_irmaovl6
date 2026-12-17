import { Cormorant_Garamond, Manrope } from 'next/font/google';
import Link from 'next/link';
import type { ReactNode } from 'react';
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

export default function GestaoNovoLayout({ children }: { children: ReactNode }) {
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
          <a
            href="https://www.vl6.com.br/"
            target="_blank"
            rel="noreferrer"
            className="vl6-portal-btn"
          >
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
          <p className="m-0">
            Loja Maçônica Verdadeira Luz nº 06 · Rio Verde, Goiás
          </p>
          <Link href="#topo" className="font-bold">
            Voltar ao topo
          </Link>
        </div>
      </footer>
    </div>
  );
}

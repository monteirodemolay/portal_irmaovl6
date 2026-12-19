import 'server-only';
import { Cormorant_Garamond, Manrope } from 'next/font/google';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { CurrentSession } from '@/lib/auth/get-current-session';
import { podePublicarPalavraDoVeneravel } from '@/modules/content/lib/palavra-do-veneravel-access';
import {
  ADMIN_AREAS,
  adminAreaHref,
  type AdminWorkspaceArea,
} from '@/modules/admin/lib/admin-tool-directory';
import { buildGestaoAreas, findAdminToolForPath } from '@/modules/admin/lib/admin-workspace';
import { MenuGestao, type ItemMenuGestao } from './menu-gestao';
import '../../inicio/inicio.css';

// Casca única da Gestão VL6 (19/12/2026), no padrão do Site Novo: a página
// inicial, as áreas e todas as telas de /admin usam este mesmo topo, o
// mesmo menu e o caminho "Gestão VL6 › Área › Tela". Sem menu lateral, sem
// abas e sem a antiga Central de Administração. A casca só desenha; papel,
// caminho e permissão continuam decididos no servidor, no admin/layout e
// em cada página.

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
.casca-gestao{container-type:inline-size;container-name:site;background:#f7f4ec;color:#1b2340;font-family:var(--font-publico-sans),Manrope,system-ui,sans-serif;min-height:100vh;box-sizing:border-box;overflow-x:clip}
.casca-gestao{--font-display:var(--font-publico-serif),'Cormorant Garamond',serif;--font-body:var(--font-publico-sans),Manrope,system-ui,sans-serif;--color-primary:213 68% 14%;--color-primary-dark:213 70% 10%;--color-accent:42 54% 54%;--color-bg:43 47% 95%;--color-border:43 41% 85%;--color-text:224 41% 18%;--color-text-muted:215 23% 34%}
.casca-gestao .font-display{font-family:var(--font-publico-serif),'Cormorant Garamond',serif}
.casca-gestao h1,.casca-gestao h2,.casca-gestao h3,.casca-gestao .font-display{font-variant-numeric:lining-nums}
.casca-gestao .vl6-wrap{box-sizing:border-box;width:100%;max-width:1180px;margin-inline:auto;padding-inline:max(16px,4%)}
.casca-gestao .vl6-marca-nome,.casca-gestao .vl6-marca-sub{white-space:normal}
.casca-gestao main{min-width:0;max-width:100%}
.casca-gestao main>*{min-width:0;max-width:100%}
.casca-gestao main .justify-between{flex-wrap:wrap;row-gap:.75rem}
.casca-gestao main .justify-between>.flex{flex-wrap:wrap}
.casca-gestao main .justify-between>.flex>a,.casca-gestao main .justify-between>.flex>button{white-space:nowrap}
@media print{.casca-topo,.casca-rodape,.casca-trilha{display:none!important}.casca-gestao{background:#fff}.casca-gestao main{max-width:none;padding:0}}
`;

export interface PassoTrilha {
  href?: string;
  titulo: string;
}

const AREA_DE_ROTA_DA_GESTAO: Record<string, { area: AdminWorkspaceArea; titulo: string }> = {
  '/admin/novo/evento': { area: 'publicar', titulo: 'Publicar pelo Evento' },
  '/admin/novo/administracao/usuario-teste': {
    area: 'portal-sistema',
    titulo: 'Conta teste do Irmão comum',
  },
};

function trilhaDe(pathname: string): { trilha: PassoTrilha[]; area: AdminWorkspaceArea | null } {
  const inicio = { href: '/admin/novo', titulo: 'Gestão VL6' };
  if (pathname === '/admin/novo') return { trilha: [], area: null };

  const daGestao = Object.entries(AREA_DE_ROTA_DA_GESTAO).find(
    ([rota]) => pathname === rota || pathname.startsWith(`${rota}/`),
  )?.[1];
  if (daGestao) {
    return {
      area: daGestao.area,
      trilha: [
        inicio,
        { href: adminAreaHref(daGestao.area), titulo: ADMIN_AREAS[daGestao.area].title },
        { titulo: daGestao.titulo },
      ],
    };
  }

  const area = (Object.keys(ADMIN_AREAS) as AdminWorkspaceArea[]).find(
    (chave) => pathname === adminAreaHref(chave),
  );
  if (area) return { area, trilha: [inicio, { titulo: ADMIN_AREAS[area].title }] };

  const tela = findAdminToolForPath(pathname);
  if (tela) {
    return {
      area: tela.area,
      trilha: [
        inicio,
        { href: adminAreaHref(tela.area), titulo: ADMIN_AREAS[tela.area].title },
        pathname === tela.href ? { titulo: tela.label } : { href: tela.href, titulo: tela.label },
      ],
    };
  }
  return { area: null, trilha: [inicio] };
}

export async function CascaGestao({
  session,
  pathname,
  children,
}: {
  session: CurrentSession;
  pathname: string;
  children: ReactNode;
}) {
  const { trilha, area } = trilhaDe(pathname);
  const areas = buildGestaoAreas(session.authContext, session.role);
  const podePalavra = await podePublicarPalavraDoVeneravel(session.authContext);
  const itens: ItemMenuGestao[] = [
    { href: '/admin/novo', titulo: 'Hoje', sub: 'Atenção, próximos e atalhos' },
    ...areas.map((item) => ({ href: item.href, titulo: item.title, sub: item.description })),
    ...(podePalavra
      ? [{ href: '/palavra-do-veneravel/publicar', titulo: 'Palavra', sub: 'Publicar a Palavra' }]
      : []),
    { href: '/admin/novo/teste-irmao', titulo: 'Portal do Irmão', sub: 'Voltar à área do Irmão' },
  ];
  const atual = pathname === '/admin/novo' ? '/admin/novo' : area ? adminAreaHref(area) : null;

  return (
    <div className={`casca-gestao ${manrope.variable} ${cormorant.variable}`}>
      <style>{CSS_CASCA}</style>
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
              <span className="vl6-marca-sub">Gestão VL6</span>
            </span>
          </Link>
          <MenuGestao itens={itens} atual={atual} />
        </div>
      </header>
      <main
        id="portal-content"
        tabIndex={-1}
        className="vl6-wrap py-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:py-8"
      >
        {trilha.length > 0 && (
          <nav aria-label="Caminho" className="casca-trilha mb-5 min-w-0">
            <ol className="m-0 flex min-w-0 list-none flex-wrap items-center gap-x-2 gap-y-1 p-0 text-sm font-bold text-[#43536b]">
              {trilha.map((passo, indice) => (
                <li key={`${passo.titulo}-${indice}`} className="flex min-w-0 items-center gap-2">
                  {indice > 0 && <span aria-hidden="true">›</span>}
                  {passo.href ? (
                    <Link
                      href={passo.href}
                      className="text-[#0b1f3a] underline-offset-4 hover:underline"
                    >
                      {passo.titulo}
                    </Link>
                  ) : (
                    <span aria-current="page" className="text-[#8a6d12]">
                      {passo.titulo}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </nav>
        )}
        {children}
      </main>
      <footer className="vl6-footer casca-rodape">
        <div className="vl6-wrap flex flex-wrap items-center justify-between gap-3 py-8">
          <p className="m-0">Loja Maçônica Verdadeira Luz nº 06 · Gestão VL6</p>
          <Link href="#topo" className="font-bold">
            Voltar ao topo
          </Link>
        </div>
      </footer>
    </div>
  );
}

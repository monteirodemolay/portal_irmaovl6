import { cormorant, manrope } from '@/lib/fonts/publico';
import Link from '@/components/link';
import type { ReactNode } from 'react';
import { SiteHeader } from '@/modules/public-home/components/site-header';
import '../../inicio/inicio.css';

// Casca nova compartilhada para os destinos internos antigos abertos a
// partir do clone do Portal do Irmão e da Administração nova (itens 8 e 9
// da verificação de 18/12/2026).
//
// Estratégia: emoldurar, sem mudar URL, sem reescrever módulo e sem tocar
// em dado ou permissão. A página antiga continua sendo a mesma, com os
// mesmos links internos, ações e gates de servidor; só a casca em volta
// (menu lateral antigo + topo antigo) é trocada pelo topo único do Site,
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

const CSS_CASCA = `
.casca-nova{container-type:inline-size;container-name:site;background:#f7f4ec;color:#1b2340;font-family:var(--font-publico-sans),Manrope,system-ui,sans-serif;min-height:100vh;box-sizing:border-box}
.casca-nova .font-display{font-family:var(--font-publico-serif),'Cormorant Garamond',serif}
.casca-nova .vl6-wrap{box-sizing:border-box;width:100%;padding-inline:max(16px,5%)}
.casca-nova main{min-width:0;max-width:100%}
.casca-nova main>*{min-width:0;max-width:100%}
.casca-nova .casca-grade{display:grid;grid-template-columns:minmax(0,1fr);min-width:0}
.casca-nova .casca-grade>*{min-width:0}
@media print{.site-topo,.casca-rodape{display:none!important}.casca-nova{background:#fff}.casca-nova main{max-width:none;padding:0}}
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
 * Menu único (Luís, 28/12/2026): o topo é o mesmo do Site (`SiteHeader`).
 * Os atalhos que só existiam no menu antigo destas telas estão no menu e
 * na busca (`itensMaisDoPortal` e `itensDeArquivoDoPortal`).
 */
export function CascaIrmaoNovo({ children }: { children: ReactNode }) {
  return (
    <div className={`casca-nova ${manrope.variable} ${cormorant.variable}`}>
      <style>{CSS_CASCA}</style>
      <a
        href="#portal-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3"
      >
        Ir para o conteúdo
      </a>
      <SiteHeader />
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
          <Link href="#topo-do-site" className="font-bold">
            Voltar ao topo
          </Link>
        </div>
      </footer>
    </div>
  );
}

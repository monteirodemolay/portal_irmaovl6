import type { ReactNode } from 'react';
import { cormorant, manrope } from '@/lib/fonts/publico';
import '@/app/inicio/inicio.css';
import { SiteHeader } from './site-header';

// Sem a classe .vl6pub de propósito: a regra dela para links venceria as
// cores dos botões do conteúdo (mesmo motivo de casca-nova.tsx).
const CSS_CASCA = `
.casca-avulsa{container-type:inline-size;container-name:site;min-height:100vh;box-sizing:border-box;background:#f7f4ec}
.casca-avulsa>main{min-width:0;max-width:100%;box-sizing:border-box}
@media print{.casca-avulsa .site-topo{display:none!important}}
`;

/**
 * Topo único do Site nas telas que não tinham menu (login, pedir acesso,
 * termos, avisos e link de presença) e no Painel da Plataforma. O miolo
 * de cada tela continua o mesmo (Luís, 28/12/2026).
 */
export function CascaAvulsa({ children }: { children: ReactNode }) {
  return (
    <div className="casca-avulsa">
      <style>{CSS_CASCA}</style>
      <div className={`${manrope.variable} ${cormorant.variable}`} style={{ display: 'contents' }}>
        <SiteHeader />
      </div>
      {children}
    </div>
  );
}

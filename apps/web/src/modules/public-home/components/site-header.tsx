import { loadSiteSessao } from '../lib/site-session';
import { SiteTopo } from './site-topo';

/**
 * Topo único do Site, com e sem login (20/12/2026). Usado pelas
 * páginas públicas e pelo Portal do Irmão, para que a passagem entre
 * eles seja imperceptível: mesmo topo, mesmo menu, mesmas fontes.
 */
export async function SiteHeader() {
  const sessao = await loadSiteSessao();
  return <SiteTopo sessao={sessao} />;
}

import 'server-only';
import { unstable_cache } from 'next/cache';

export const TOP_BANNER_CACHE_TAG = 'public-top-banner';

export interface TopBanner {
  texto: string;
  inicio: string;
  saida: string;
  ativo: boolean;
}

export const DEFAULT_TOP_BANNER: TopBanner = {
  texto: 'Estamos em recesso. As atividades retornam em janeiro de 2027.',
  inicio: '',
  saida: '2027-01-24',
  ativo: true,
};

export function topBannerFromTexts(textos: Record<string, string> | null | undefined): TopBanner {
  if (!textos || !('avisoTopoTexto' in textos)) return DEFAULT_TOP_BANNER;
  return {
    texto: textos.avisoTopoTexto ?? '',
    inicio: textos.avisoTopoInicio ?? '',
    saida: textos.avisoTopoSaida ?? '',
    ativo: textos.avisoTopoAtivo !== 'false',
  };
}

export function isTopBannerVisible(banner: TopBanner, now = new Date()): boolean {
  if (!banner.ativo || !banner.texto.trim()) return false;
  if (banner.inicio && now < new Date(`${banner.inicio}T00:00:00-03:00`)) return false;
  if (banner.saida && now >= new Date(`${banner.saida}T00:00:00-03:00`)) return false;
  return true;
}

/** Situação da faixa no vocabulário único: Rascunho, Publicado ou Encerrado. */
export function situacaoDaFaixa(banner: TopBanner, now = new Date()): 'rascunho' | 'publicado' | 'encerrado' {
  if (!banner.ativo || !banner.texto.trim()) return 'rascunho';
  if (banner.saida && now >= new Date(`${banner.saida}T00:00:00-03:00`)) return 'encerrado';
  return 'publicado';
}

async function readTopBanner(tenantId: string): Promise<TopBanner> {
  // Importação dinâmica: a casca pública entra em todas as páginas do
  // site e não deve puxar a infraestrutura inteira para o pacote de
  // cada uma delas no build.
  const { createServerContainer } = await import('@vl6/infra');
  const container = createServerContainer();
  const settings = await container.repositories.tenantSettings.findByTenantId(tenantId);
  return topBannerFromTexts(settings?.textosInstitucionais);
}

const readTopBannerShared = unstable_cache(readTopBanner, ['public-top-banner-v1'], {
  revalidate: 60 * 60,
  tags: [TOP_BANNER_CACHE_TAG],
});

/** Uma leitura pequena em cache. Salvar ou retirar invalida a etiqueta. */
export async function loadTopBanner(): Promise<TopBanner> {
  try {
    const { getCurrentTenant } = await import('@/lib/tenant/get-current-tenant');
    const current = await getCurrentTenant();
    if (!current) return DEFAULT_TOP_BANNER;
    return await readTopBannerShared(current.tenant.id);
  } catch {
    return DEFAULT_TOP_BANNER;
  }
}

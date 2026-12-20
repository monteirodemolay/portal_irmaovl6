import type { MetadataRoute } from 'next';
import { loadPublicGestoes, loadPublicHome } from '@/modules/public-home/lib/load-public-home';
import { loadPublicBiographies } from '@/modules/public-home/lib/load-public-biographies';

const PUBLIC_SITE_URL = 'https://www.vl6.com.br';

const PUBLIC_ROUTES = [
  '',
  '/gestao',
  '/gestoes',
  '/palavra-do-veneravel',
  '/noticias',
  '/historia',
  '/linha-do-tempo',
  '/ex-veneraveis',
  '/a-maconaria',
  '/paramaconicas',
  '/contato',
] as const;

function publicUrl(path: string): string {
  const cleanPath = path.replace(/^\/inicio(?=\/|$)/, '');
  return `${PUBLIC_SITE_URL}${cleanPath === '/' ? '' : cleanPath}`;
}

function lastModified(value: string | null): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/**
 * Mapa do site público no domínio final. Só entram páginas públicas,
 * Notícias e Palavra publicadas e Gestões. Login, administração e área
 * do Irmão ficam fora.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [home, gestoes, biografias] = await Promise.all([
    loadPublicHome().catch(() => null),
    loadPublicGestoes().catch(() => []),
    loadPublicBiographies().catch(() => []),
  ]);

  const routes: MetadataRoute.Sitemap = PUBLIC_ROUTES.map((path) => ({
    url: publicUrl(path || '/'),
    changeFrequency:
      path === '' || path === '/noticias' || path === '/palavra-do-veneravel'
        ? 'weekly'
        : 'monthly',
    priority: path === '' ? 1 : 0.8,
  }));

  for (const item of [...(home?.noticias ?? []), ...(home?.palavras ?? [])]) {
    routes.push({
      url: publicUrl(item.href),
      lastModified: lastModified(item.dataPublicacao),
      changeFrequency: 'monthly',
      priority: 0.7,
    });
  }

  for (const gestao of gestoes) {
    routes.push({
      url: publicUrl(`/gestoes/${gestao.slug}`),
      lastModified: lastModified(gestao.periodoFim),
      changeFrequency: 'yearly',
      priority: 0.6,
    });
  }

  // Biografia de cada Ex-Venerável, com endereço próprio (20/12/2026).
  for (const bio of biografias) {
    routes.push({
      url: publicUrl(`/ex-veneraveis/${bio.slug}`),
      lastModified: lastModified(bio.atualizadoEm),
      changeFrequency: 'yearly',
      priority: bio.publicada ? 0.6 : 0.4,
    });
  }

  return Array.from(new Map(routes.map((route) => [route.url, route])).values());
}

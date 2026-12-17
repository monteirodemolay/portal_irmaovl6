import type { MetadataRoute } from 'next';

/**
 * Buscadores só no site público. Portal fechado, login, administração e
 * rotas internas ficam fora do índice.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin',
          '/api',
          '/dashboard',
          '/acervo',
          '/conhecimento',
          '/irmaos',
          '/avisos',
          '/biblioteca',
          '/arquivos',
          '/agenda',
          '/eventos',
          '/galeria',
          '/downloads',
          '/links-uteis',
          '/login',
          '/plataforma',
          '/offline',
        ],
      },
    ],
    sitemap: 'https://www.vl6.com.br/sitemap.xml',
    host: 'https://www.vl6.com.br',
  };
}

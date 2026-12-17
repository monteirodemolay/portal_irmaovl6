// Manifesto do site público, servido no www no lugar do manifesto do
// Portal. O Next injeta o link do app/manifest.ts em todas as páginas e
// não há como retirar esse link só nas páginas públicas; sem esta rota,
// o endereço voltava para o Portal e o navegador bloqueava a leitura.
// É só a identificação do site: display browser, sem aplicativo e sem
// registro de service worker no domínio público.
export function GET() {
  return Response.json(
    {
      name: 'Loja Maçônica Verdadeira Luz nº 06',
      short_name: 'Verdadeira Luz',
      description:
        'Loja Maçônica Verdadeira Luz nº 06, em Rio Verde, jurisdicionada à Grande Loja Maçônica do Estado de Goiás.',
      start_url: '/',
      scope: '/',
      display: 'browser',
      lang: 'pt-BR',
      background_color: '#F5F7FA',
      theme_color: '#061C36',
      icons: [
        { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      ],
    },
    {
      headers: {
        'Content-Type': 'application/manifest+json',
        'Cache-Control': 'public, max-age=3600',
      },
    },
  );
}

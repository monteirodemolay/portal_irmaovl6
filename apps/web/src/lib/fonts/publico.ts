import localFont from 'next/font/local';

/**
 * Fontes do site público e da Gestão nova: Manrope no texto e Cormorant
 * Garamond nos títulos. Desde 20/12/2026 os arquivos vêm junto com o
 * código (copiados dos pacotes @fontsource, licença OFL, em ./arquivos),
 * porque a publicação na Vercel falhava quando não conseguia baixar as
 * fontes do Google na hora de montar o site. Mesmos pesos e estilos de antes.
 */
export const manrope = localFont({
  src: [
    { path: './arquivos/manrope-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './arquivos/manrope-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: './arquivos/manrope-latin-700-normal.woff2', weight: '700', style: 'normal' },
    { path: './arquivos/manrope-latin-800-normal.woff2', weight: '800', style: 'normal' },
  ],
  variable: '--font-publico-sans',
  display: 'swap',
  fallback: ['system-ui', 'sans-serif'],
});

export const cormorant = localFont({
  src: [
    {
      path: './arquivos/cormorant-garamond-latin-500-normal.woff2',
      weight: '500',
      style: 'normal',
    },
    {
      path: './arquivos/cormorant-garamond-latin-500-italic.woff2',
      weight: '500',
      style: 'italic',
    },
    {
      path: './arquivos/cormorant-garamond-latin-600-normal.woff2',
      weight: '600',
      style: 'normal',
    },
    {
      path: './arquivos/cormorant-garamond-latin-600-italic.woff2',
      weight: '600',
      style: 'italic',
    },
    {
      path: './arquivos/cormorant-garamond-latin-700-normal.woff2',
      weight: '700',
      style: 'normal',
    },
    {
      path: './arquivos/cormorant-garamond-latin-700-italic.woff2',
      weight: '700',
      style: 'italic',
    },
  ],
  variable: '--font-publico-serif',
  display: 'swap',
  fallback: ['Georgia', 'serif'],
});

import type { Metadata } from 'next';
import { Cormorant_Garamond, Manrope } from 'next/font/google';
import type { ReactNode } from 'react';
import '@/modules/public-site/site.css';

// Visual aprovado por Luís em 16/12/2026 (Proposta B modernizada): serifa
// Cormorant Garamond nos títulos e Manrope no texto. Só o site público carrega.
const serif = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-site-serif',
  display: 'swap',
});
const sans = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '700', '800'],
  variable: '--font-site-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Loja Maçônica Verdadeira Luz nº 06 · Rio Verde',
    template: '%s · Verdadeira Luz nº 06',
  },
  description:
    'Loja Maçônica Verdadeira Luz nº 06, de Rio Verde (GO), fundada em 1947 e jurisdicionada à Grande Loja Maçônica do Estado de Goiás.',
  openGraph: { siteName: 'Loja Maçônica Verdadeira Luz nº 06', locale: 'pt_BR', type: 'website' },
};

export default function PublicLayout({ children }: { children: ReactNode }) {
  return <div className={`${serif.variable} ${sans.variable}`}>{children}</div>;
}

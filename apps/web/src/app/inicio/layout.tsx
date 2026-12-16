import { EB_Garamond, Raleway } from 'next/font/google';
import type { ReactNode } from 'react';

// Mesmas famílias do vl6.com.br atual (Wix): Raleway nos títulos, menu e
// textos; EB Garamond nos trechos serifados. Só a página pública carrega.
const raleway = Raleway({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-publico-sans',
  display: 'swap',
});
const garamond = EB_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-publico-serif',
  display: 'swap',
});

export default function PublicLayout({ children }: { children: ReactNode }) {
  return <div className={`${raleway.variable} ${garamond.variable}`}>{children}</div>;
}

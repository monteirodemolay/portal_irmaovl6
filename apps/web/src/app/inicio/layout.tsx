import { Cormorant_Garamond, Manrope } from 'next/font/google';
import type { ReactNode } from 'react';
import './inicio.css';

// Modelo do Claude para o site público: Cormorant Garamond nos títulos e
// Manrope no texto e na interface. Fontes e CSS só de /inicio, sem tocar
// o Portal principal.
const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '700', '800'],
  variable: '--font-publico-sans',
  display: 'swap',
});
const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-publico-serif',
  display: 'swap',
});

export default function PublicLayout({ children }: { children: ReactNode }) {
  return <div className={`${manrope.variable} ${cormorant.variable}`}>{children}</div>;
}

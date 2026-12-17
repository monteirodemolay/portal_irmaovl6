import type { Metadata } from 'next';
import { Cormorant_Garamond, Manrope } from 'next/font/google';
import { headers } from 'next/headers';
import type { ReactNode } from 'react';
import { PATHNAME_HEADER } from '@/middleware';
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

const PUBLIC_SITE_URL = 'https://www.vl6.com.br';
const PUBLIC_DESCRIPTION =
  'Loja Maçônica Verdadeira Luz nº 06, em Rio Verde, jurisdicionada à Grande Loja Maçônica do Estado de Goiás.';
// Brasão oficial em 1200 x 630 para a prévia do WhatsApp e das redes.
// A versão na URL evita a prévia antiga guardada sem imagem.
const SHARE_IMAGE_URL = `${PUBLIC_SITE_URL}/compartilhar-verdadeira-luz?v=20261217`;

/**
 * Canonical e Open Graph sempre no domínio público final, mesmo durante
 * a transição em portal.vl6.com.br/inicio. A rota interna perde o
 * prefixo /inicio para virar o endereço que o visitante verá no www.
 */
export async function generateMetadata(): Promise<Metadata> {
  const headerList = await headers();
  const pathname = headerList.get(PATHNAME_HEADER) ?? '/inicio';
  const publicPath = pathname.replace(/^\/inicio(?=\/|$)/, '') || '/';
  const canonical = `${PUBLIC_SITE_URL}${publicPath === '/' ? '' : publicPath}`;

  return {
    metadataBase: new URL(PUBLIC_SITE_URL),
    // Site público sem manifesto: o aplicativo instalável é do Portal.
    // Sem isto, o Next injeta o link do app/manifest.ts e, no www, o
    // endereço volta para o Portal e o navegador bloqueia a leitura.
    manifest: null,
    description: PUBLIC_DESCRIPTION,
    alternates: { canonical },
    openGraph: {
      type: 'website',
      locale: 'pt_BR',
      siteName: 'Verdadeira Luz nº 06',
      title: 'Verdadeira Luz nº 06 · Loja Maçônica em Rio Verde',
      description: PUBLIC_DESCRIPTION,
      url: canonical,
      images: [
        {
          url: SHARE_IMAGE_URL,
          width: 1200,
          height: 630,
          alt: 'Brasão da Loja Maçônica Verdadeira Luz nº 06',
          type: 'image/jpeg',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: 'Verdadeira Luz nº 06 · Loja Maçônica em Rio Verde',
      description: PUBLIC_DESCRIPTION,
      images: [SHARE_IMAGE_URL],
    },
  };
}

export default function PublicLayout({ children }: { children: ReactNode }) {
  return <div className={`${manrope.variable} ${cormorant.variable}`}>{children}</div>;
}

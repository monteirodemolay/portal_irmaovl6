import type { Metadata, Viewport } from 'next';
import { cookies, headers } from 'next/headers';
import { DEFAULT_LOCALE } from '@vl6/shared';
import { brandingToCssVariables, cssVariablesToStyleString } from '@vl6/ui';
import { getCurrentTenant } from '@/lib/tenant/get-current-tenant';
import { getDictionary } from '@/lib/i18n/get-dictionary';
import { ServiceWorkerRegister } from '@/lib/pwa/service-worker-register';
import { Providers } from './providers';
import { RegistroDeAcesso } from '@/modules/metricas/components/registro-de-acesso';
import './globals.css';

// O aplicativo instalável é do Portal do Irmão. No domínio público o
// manifesto não entra: lá /manifest.webmanifest volta para o Portal e o
// navegador bloqueia a leitura.
const PUBLIC_HOSTS = new Set(['www.vl6.com.br', 'vl6.com.br']);

export async function generateMetadata(): Promise<Metadata> {
  const current = await getCurrentTenant();
  const branding = current?.branding;
  const host = (await headers()).get('host')?.split(':')[0]?.trim().toLowerCase() ?? '';

  return {
    title: current ? current.tenant.nome : 'Portal do Irmão',
    description: current
      ? `Portal oficial da ${current.tenant.nome}`
      : 'Plataforma multi-tenant para Lojas Maçônicas.',
    // null retira também o link que o Next injeta sozinho por causa do
    // app/manifest.ts; undefined manteria o manifesto do Portal no www.
    manifest: PUBLIC_HOSTS.has(host) ? null : '/manifest.webmanifest',
    icons: branding?.faviconUrl
      ? { icon: branding.faviconUrl, apple: branding.faviconUrl }
      : {
          icon: [
            { url: '/icons/icon-32.png', sizes: '32x32', type: 'image/png' },
            { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          ],
          apple: { url: '/icons/icon-180.png', sizes: '180x180', type: 'image/png' },
        },
    appleWebApp: {
      title: current ? current.tenant.nome : 'Portal do Irmão',
      statusBarStyle: 'default',
    },
  };
}

export async function generateViewport(): Promise<Viewport> {
  const current = await getCurrentTenant();
  return {
    width: 'device-width',
    initialScale: 1,
    themeColor: current?.branding.corPrimaria ?? '#061C36',
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Sem checagem de tenant aqui: `notFound()` chamado a partir do layout
  // raiz não consegue renderizar `app/not-found.tsx` corretamente (não há
  // layout acima para prover o boundary) — o guard de sessão fica em cada
  // grupo de rota (`(member)/layout.tsx`, `admin/layout.tsx`) e em `/`
  // (`app/page.tsx`), não existe mais grupo público (docs/architecture/07 §7.0).
  const current = await getCurrentTenant();

  const cookieStore = await cookies();
  const themePreference = cookieStore.get('theme')?.value;

  // Sem tenant (rota /plataforma), fica nos tokens padrão de globals.css —
  // o Administrador Geral não veste a marca de nenhuma Loja específica.
  const styleString = current
    ? cssVariablesToStyleString(brandingToCssVariables(current.branding))
    : '';
  const locale = current?.locale ?? DEFAULT_LOCALE;
  const dictionary = getDictionary(locale);

  return (
    <html
      lang={locale}
      data-theme={
        themePreference === 'dark' || themePreference === 'light' ? themePreference : undefined
      }
      style={{ colorScheme: themePreference === 'dark' ? 'dark' : 'light' }}
    >
      <head>
        <style dangerouslySetInnerHTML={{ __html: `:root { ${styleString} }` }} />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var p=JSON.parse(localStorage.getItem('vl6:personalizacao')||'{}');var r=document.documentElement;if(p.fontScale)r.setAttribute('data-font-scale',p.fontScale);if(p.highContrast)r.setAttribute('data-high-contrast','');if(p.reduceMotion)r.setAttribute('data-reduce-motion','');}catch(e){}",
          }}
        />
      </head>
      <body>
        <Providers dictionary={dictionary}>{children}</Providers>
        <RegistroDeAcesso />
        <ServiceWorkerRegister />
        {/* Sem WebVitalsReporter desde 21/12/2026: mandava até 5 chamadas ao
            servidor por página, só para virar log, e gastava a cota de CPU
            grátis da Vercel. O Sentry já mede o desempenho por amostragem. */}
      </body>
    </html>
  );
}

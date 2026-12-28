import type { ReactNode } from 'react';
import { requirePlatformAdmin } from '@/lib/auth/require-platform-admin';
import { CascaAvulsa } from '@/modules/public-home/components/casca-avulsa';

/**
 * Platform authentication stays independent of tenant branding and membership.
 * O menu é o único do Site (28/12/2026), com Lojas e Nova Loja no fim.
 */
export default async function PlatformLayout({ children }: { children: ReactNode }) {
  await requirePlatformAdmin();
  return (
    <CascaAvulsa>
      <main id="portal-content" tabIndex={-1} className="vl6-wrap w-full py-5 sm:py-8">
        <p className="text-muted m-0 mb-4 text-sm font-semibold">Painel da Plataforma</p>
        {children}
      </main>
    </CascaAvulsa>
  );
}

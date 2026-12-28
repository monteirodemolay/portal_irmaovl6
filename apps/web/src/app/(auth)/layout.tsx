import type { ReactNode } from 'react';
import { CascaAvulsa } from '@/modules/public-home/components/casca-avulsa';

/** Login e pedir acesso com o topo único do Site (28/12/2026). */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return <CascaAvulsa>{children}</CascaAvulsa>;
}

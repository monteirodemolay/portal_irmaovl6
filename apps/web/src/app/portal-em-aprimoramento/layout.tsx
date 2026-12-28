import type { ReactNode } from 'react';
import { CascaAvulsa } from '@/modules/public-home/components/casca-avulsa';

/** Aviso de aprimoramento com o topo único do Site (28/12/2026). */
export default function AprimoramentoLayout({ children }: { children: ReactNode }) {
  return <CascaAvulsa>{children}</CascaAvulsa>;
}

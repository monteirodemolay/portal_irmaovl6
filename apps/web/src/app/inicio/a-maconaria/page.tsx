import type { Metadata } from 'next';
import { A_MACONARIA, A_MACONARIA_TITULO } from '@/modules/public-home/lib/institutional-content';
import { PublicPageTitle, PublicShell } from '@/modules/public-home/components/public-shell';
import { PublicInstitutionalText } from '@/modules/public-home/components/public-institutional';

export const metadata: Metadata = { title: 'A Maçonaria · Portal VL6' };

/**
 * Correspondente pública de vl6.com.br/amaconaria, com o mesmo texto,
 * vinculada para não quebrar o endereço no corte futuro de domínio.
 */
export default function PublicMaconariaPage() {
  return (
    <PublicShell>
      <PublicPageTitle>{A_MACONARIA_TITULO}</PublicPageTitle>
      <PublicInstitutionalText blocos={A_MACONARIA} />
    </PublicShell>
  );
}

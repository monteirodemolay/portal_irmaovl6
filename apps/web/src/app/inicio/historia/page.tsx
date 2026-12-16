import type { Metadata } from 'next';
import { HISTORIA, HISTORIA_TITULO } from '@/modules/public-home/lib/institutional-content';
import { PublicPageTitle, PublicShell } from '@/modules/public-home/components/public-shell';
import { PublicInstitutionalText } from '@/modules/public-home/components/public-institutional';

export const metadata: Metadata = { title: 'História · Portal VL6' };

/** História da Loja, com o texto do vl6.com.br/historia, sem leitura do banco. */
export default function PublicHistoriaPage() {
  return (
    <PublicShell>
      <PublicPageTitle>{HISTORIA_TITULO}</PublicPageTitle>
      <PublicInstitutionalText blocos={HISTORIA} />
    </PublicShell>
  );
}

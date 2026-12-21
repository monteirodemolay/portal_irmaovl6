import type { Metadata } from 'next';
import { PublicShell } from '@/modules/public-home/components/public-shell';
import { PublicPublicationsList } from '@/modules/member-publication/components/public-publications';
import { loadPublicPublications } from '@/modules/member-publication/lib/load-public-publications';

export const metadata: Metadata = { title: 'Produções dos Irmãos · Verdadeira Luz nº 06' };

export default async function PublicPublicationsPage() {
  const itens = await loadPublicPublications();
  return (
    <PublicShell>
      <PublicPublicationsList itens={itens} />
    </PublicShell>
  );
}

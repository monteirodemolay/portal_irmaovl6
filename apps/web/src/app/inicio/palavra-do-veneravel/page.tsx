import type { Metadata } from 'next';
import { loadPublicHome } from '@/modules/public-home/lib/load-public-home';
import { PublicPalavraList } from '@/modules/public-home/components/public-editorial';
import { PublicShell } from '@/modules/public-home/components/public-shell';

export const metadata: Metadata = { title: 'Palavra do Venerável · Verdadeira Luz nº 06' };

export default async function PublicPalavraListPage() {
  const data = await loadPublicHome();
  return (
    <PublicShell>
      <PublicPalavraList
        items={data.palavras}
        veneravelNome={data.gestaoVigente?.veneravelNome ?? null}
        legacyUrl="https://www.vl6.com.br/blog/categories/palavra-do-veneravel"
      />
    </PublicShell>
  );
}

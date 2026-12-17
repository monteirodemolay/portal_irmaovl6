import type { Metadata } from 'next';
import { loadPublicGestoes, loadPublicHome } from '@/modules/public-home/lib/load-public-home';
import { PublicPalavraList } from '@/modules/public-home/components/public-editorial';
import { PublicShell } from '@/modules/public-home/components/public-shell';

export const metadata: Metadata = { title: 'Palavra do Venerável · Verdadeira Luz nº 06' };

export default async function PublicPalavraListPage() {
  const [data, gestoes] = await Promise.all([loadPublicHome(), loadPublicGestoes()]);
  return (
    <PublicShell>
      <PublicPalavraList
        items={data.palavras}
        veneravelNome={data.gestaoVigente?.veneravelNome ?? null}
        gestaoVigente={data.gestaoVigente}
        gestoes={gestoes}
        brasaoUrl={data.brasaoUrl}
        legacyUrl="https://www.vl6.com.br/blog/categories/palavra-do-veneravel"
      />
    </PublicShell>
  );
}

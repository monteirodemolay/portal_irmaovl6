import type { Metadata } from 'next';
import { loadPublicHome } from '@/modules/public-home/lib/load-public-home';
import { PublicShell } from '@/modules/public-home/components/public-shell';
import { PublicEditorialList } from '@/modules/public-home/components/public-editorial';

export const metadata: Metadata = { title: 'Palavra do Venerável · Portal VL6' };

export default async function PublicPalavraListPage() {
  const data = await loadPublicHome();
  const veneravel = data.gestaoVigente?.veneravelNome;
  return (
    <PublicShell tenantNome={data.tenantNome} brasaoUrl={data.brasaoUrl} gestaoNome={data.gestaoVigente?.nome ?? null}>
      <PublicEditorialList
        titulo="Palavra do Venerável"
        descricao={veneravel ? `A palavra do Venerável Mestre ${veneravel}, com as palavras anteriores em arquivo próprio, sem misturar com Notícias.` : 'A palavra do Venerável Mestre, com as palavras anteriores em arquivo próprio, sem misturar com Notícias.'}
        items={data.palavras}
        legacyUrl="https://www.vl6.com.br/blog/categories/palavra-do-veneravel"
        legacyLabel="Palavras anteriores no site atual"
      />
    </PublicShell>
  );
}

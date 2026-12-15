import type { Metadata } from 'next';
import { loadPublicHome } from '@/modules/public-home/lib/load-public-home';
import { PublicShell } from '@/modules/public-home/components/public-shell';
import { PublicEditorialList } from '@/modules/public-home/components/public-editorial';

export const metadata: Metadata = { title: 'Notícias · Portal VL6' };

export default async function PublicNewsListPage() {
  const data = await loadPublicHome();
  return (
    <PublicShell tenantNome={data.tenantNome} brasaoUrl={data.brasaoUrl} gestaoNome={data.gestaoVigente?.nome ?? null}>
      <PublicEditorialList
        titulo="Notícias"
        descricao="Acontecimentos, sessões, ações e registros institucionais da Verdadeira Luz nº 6."
        items={data.noticias}
        legacyUrl="https://www.vl6.com.br/blog/categories/notícias"
        legacyLabel="Mais notícias no site atual"
      />
    </PublicShell>
  );
}

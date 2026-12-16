import type { Metadata } from 'next';
import { loadPublicHome } from '@/modules/public-home/lib/load-public-home';
import { PublicEditorialList } from '@/modules/public-home/components/public-editorial';
import { PublicShell } from '@/modules/public-home/components/public-shell';

export const metadata: Metadata = { title: 'Notícias · Verdadeira Luz nº 06' };

export default async function PublicNewsListPage() {
  const data = await loadPublicHome();
  return (
    <PublicShell>
      <PublicEditorialList
        titulo="Notícias"
        descricao="Sessões, eventos, ações sociais e a vida da Loja, publicadas pela Redação."
        items={data.noticias}
        legacyUrl="https://www.vl6.com.br/blog/categories/notícias"
        legacyLabel="Mais notícias no site atual"
      />
    </PublicShell>
  );
}

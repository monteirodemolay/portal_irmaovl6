import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { loadPublicEditorialDetail } from '@/modules/public-home/lib/load-public-home';
import { PublicEditorialDetail } from '@/modules/public-home/components/public-editorial';
import { PublicShell } from '@/modules/public-home/components/public-shell';

export const metadata: Metadata = { title: 'Notícia · Verdadeira Luz nº 06' };

export default async function PublicNewsDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  if (decoded.toLowerCase().startsWith('palavra-do-veneravel')) {
    redirect(`/inicio/palavra-do-veneravel/${decoded}`);
  }
  const result = await loadPublicEditorialDetail(decoded, 'Notícias');
  if (!result) notFound();
  return (
    <PublicShell>
      <PublicEditorialDetail
        item={result.item}
        conteudoHtml={result.conteudoHtml}
        voltarHref="/inicio/noticias"
        voltarLabel="Notícias"
        relacionadas={result.data.noticias.filter((item) => item.slug !== result.item.slug)}
      />
    </PublicShell>
  );
}

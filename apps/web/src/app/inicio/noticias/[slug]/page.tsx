import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { loadPublicEditorialDetail } from '@/modules/public-home/lib/load-public-home';
import { PublicShell } from '@/modules/public-home/components/public-shell';
import { PublicEditorialDetail } from '@/modules/public-home/components/public-editorial';

export const metadata: Metadata = { title: 'Notícia · Portal VL6' };

export default async function PublicNewsDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const decoded = decodeURIComponent(slug);
  if (decoded.toLowerCase().startsWith('palavra-do-veneravel')) {
    redirect(`/inicio/palavra-do-veneravel/${decoded}`);
  }
  const result = await loadPublicEditorialDetail(decoded, 'Notícias');
  if (!result) notFound();
  return (
    <PublicShell tenantNome={result.data.tenantNome} brasaoUrl={result.data.brasaoUrl} gestaoNome={result.data.gestaoVigente?.nome ?? null}>
      <PublicEditorialDetail item={result.item} conteudoHtml={result.conteudoHtml} voltarHref="/inicio/noticias" voltarLabel="Mais notícias" />
    </PublicShell>
  );
}

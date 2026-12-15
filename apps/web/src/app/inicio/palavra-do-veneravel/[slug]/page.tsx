import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { loadPublicEditorialDetail } from '@/modules/public-home/lib/load-public-home';
import { PublicShell } from '@/modules/public-home/components/public-shell';
import { PublicEditorialDetail } from '@/modules/public-home/components/public-editorial';

export const metadata: Metadata = { title: 'Palavra do Venerável · Portal VL6' };

export default async function PublicPalavraDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await loadPublicEditorialDetail(decodeURIComponent(slug), 'Palavra do Venerável');
  if (!result) notFound();
  return (
    <PublicShell tenantNome={result.data.tenantNome} brasaoUrl={result.data.brasaoUrl} gestaoNome={result.data.gestaoVigente?.nome ?? null}>
      <PublicEditorialDetail item={result.item} conteudoHtml={result.conteudoHtml} voltarHref="/inicio/palavra-do-veneravel" voltarLabel="Palavras anteriores" />
    </PublicShell>
  );
}

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { loadPublicEditorialDetail } from '@/modules/public-home/lib/load-public-home';
import { PublicEditorialDetail } from '@/modules/public-home/components/public-editorial';
import { PublicShell } from '@/modules/public-home/components/public-shell';

export const metadata: Metadata = { title: 'Palavra do Venerável · Verdadeira Luz nº 06' };

export default async function PublicPalavraDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await loadPublicEditorialDetail(decodeURIComponent(slug), 'Palavra do Venerável');
  if (!result) notFound();
  return (
    <PublicShell>
      <PublicEditorialDetail
        item={result.item}
        conteudoHtml={result.conteudoHtml}
        voltarHref="/inicio/palavra-do-veneravel"
        voltarLabel="Palavra do Venerável"
        relacionadas={result.data.palavras.filter((item) => item.slug !== result.item.slug)}
        assinatura={result.assinatura}
      />
    </PublicShell>
  );
}

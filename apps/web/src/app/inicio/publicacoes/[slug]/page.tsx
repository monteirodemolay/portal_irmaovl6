import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PublicShell } from '@/modules/public-home/components/public-shell';
import { PublicPublicationDetail } from '@/modules/member-publication/components/public-publications';
import {
  loadPublicPublication,
  loadPublicPublications,
} from '@/modules/member-publication/lib/load-public-publications';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const p = await loadPublicPublication(decodeURIComponent(slug));
  return {
    title: p ? `${p.titulo} · Produções dos Irmãos` : 'Produções dos Irmãos · Verdadeira Luz nº 06',
    description: p?.resumo || undefined,
  };
}

export default async function PublicPublicationPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const todas = await loadPublicPublications();
  const p = todas.find((x) => x.slug === decodeURIComponent(slug));
  if (!p) notFound();
  const outras = todas
    .filter((o) => o.id !== p.id && o.autorMemberIds.some((id) => p.autorMemberIds.includes(id)))
    .slice(0, 4);
  return (
    <PublicShell>
      <PublicPublicationDetail p={p} outras={outras} />
    </PublicShell>
  );
}

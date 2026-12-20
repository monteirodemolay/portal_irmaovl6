import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { loadPublicBiography } from '@/modules/public-home/lib/load-public-biographies';
import { ExVeneraveisBody } from '../ex-veneraveis-body';

const PUBLIC_SITE_URL = 'https://www.vl6.com.br';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const bio = await loadPublicBiography(slug);
  if (!bio) return { title: 'Ex-Veneráveis · Verdadeira Luz nº 06' };
  const titulo = `${bio.nome} · Ex-Venerável · Verdadeira Luz nº 06`;
  const url = `${PUBLIC_SITE_URL}/ex-veneraveis/${bio.slug}`;
  return {
    title: titulo,
    description: bio.descricao,
    alternates: { canonical: url },
    openGraph: {
      type: 'profile',
      title: titulo,
      description: bio.descricao,
      url,
      siteName: 'Verdadeira Luz nº 06',
      locale: 'pt_BR',
      ...(bio.fotoUrl ? { images: [{ url: bio.fotoUrl, alt: `Foto de ${bio.nome}` }] } : {}),
    },
    twitter: {
      card: bio.fotoUrl ? 'summary_large_image' : 'summary',
      title: titulo,
      description: bio.descricao,
    },
  };
}

/** Endereço próprio da biografia de cada Ex-Venerável, com o pop-up já aberto. */
export default async function PublicExVeneravelPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const bio = await loadPublicBiography(slug);
  if (!bio) notFound();
  return <ExVeneraveisBody slug={bio.slug} />;
}

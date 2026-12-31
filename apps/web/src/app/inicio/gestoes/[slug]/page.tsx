import { notFound, redirect } from 'next/navigation';
import { loadPublicBiographies } from '@/modules/public-home/lib/load-public-biographies';
import { loadPublicGestoes } from '@/modules/public-home/lib/load-public-home';

/**
 * Cada Gestão passou a morar na página do Ex-Venerável que a conduziu, e
 * a atual em /inicio/gestao (Luís, 31/12/2026). O endereço antigo pelo ano
 * leva direto à Gestão certa.
 */
export default async function PublicGestaoPeloAnoPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const gestao = (await loadPublicGestoes()).find((item) => item.slug === slug);
  if (!gestao) notFound();
  if (gestao.vigente) redirect('/inicio/gestao');
  const bio = (await loadPublicBiographies()).find((item) =>
    item.gestoes.some((dele) => dele.slug === slug),
  );
  redirect(
    bio ? `/inicio/ex-veneraveis/${bio.slug}#gestao-${slug}` : '/inicio/gestoes#galeria-de-honra',
  );
}

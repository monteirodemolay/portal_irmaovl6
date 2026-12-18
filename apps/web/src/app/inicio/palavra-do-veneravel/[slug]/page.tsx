import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { loadMateria, loadMaterias, loadSiteConteudo } from '@/modules/public-site/lib/load-site';
import { hrefMateria } from '@/modules/public-site/components/parts';
import { MateriaPage } from '@/modules/public-site/components/materia-page';

export const revalidate = 600;

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const materia = await loadMateria(decodeURIComponent((await params).slug));
  if (!materia) return { title: 'Palavra do Venerável' };
  return {
    title: materia.titulo,
    description: materia.resumo.slice(0, 200),
    openGraph: {
      title: materia.titulo,
      description: materia.resumo.slice(0, 200),
      images: materia.capaUrl ? [materia.capaUrl] : [],
      type: 'article',
    },
  };
}

export default async function SitePalavraLeituraPage({ params }: Params) {
  const slug = decodeURIComponent((await params).slug);
  const [conteudo, materia, relacionadas] = await Promise.all([
    loadSiteConteudo(),
    loadMateria(slug),
    loadMaterias('Palavra do Venerável', 4),
  ]);
  if (!materia) notFound();
  if (materia.editoria !== 'Palavra do Venerável') permanentRedirect(hrefMateria(materia));
  return <MateriaPage conteudo={conteudo} materia={materia} relacionadas={relacionadas.itens} />;
}

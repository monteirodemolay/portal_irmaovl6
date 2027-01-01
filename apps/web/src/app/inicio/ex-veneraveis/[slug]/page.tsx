import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from '@/components/link';
import {
  loadPublicBiographies,
  loadPublicBiography,
} from '@/modules/public-home/lib/load-public-biographies';
import { loadPublicGestaoDetail } from '@/modules/public-home/lib/load-public-home';
import type { PublicBiographyView } from '@/modules/public-home/lib/public-biography-view';
import {
  ExVeneravelFicha,
  ExVeneravelTopo,
  rotuloDo,
} from '@/modules/public-home/components/ex-veneravel-ficha';
import {
  PublicGestaoEventos,
  PublicGestaoMaterias,
} from '@/modules/public-home/components/public-gestao';
import { PublicShell } from '@/modules/public-home/components/public-shell';
import { loadSiteSessao } from '@/modules/public-home/lib/site-session';

const PUBLIC_SITE_URL = 'https://www.vl6.com.br';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const bio = await loadPublicBiography(slug);
  if (!bio) return { title: 'Ex-Veneráveis · Verdadeira Luz nº 06' };
  const titulo = `${bio.nome} · ${rotuloDo(bio)} · Verdadeira Luz nº 06`;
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

/** Dados estruturados de pessoa para o Google, só com o que a página mostra. */
function personJsonLd(bio: PublicBiographyView) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: bio.nome,
    url: `${PUBLIC_SITE_URL}/ex-veneraveis/${bio.slug}`,
    description: bio.descricao,
    ...(bio.fotoUrl ? { image: bio.fotoUrl } : {}),
    ...(bio.vida?.profissao ? { jobTitle: bio.vida.profissao } : {}),
    ...(bio.datas?.cidadeNatal ? { birthPlace: bio.datas.cidadeNatal } : {}),
    memberOf: {
      '@type': 'Organization',
      name: 'Loja Maçônica Verdadeira Luz nº 06',
      url: PUBLIC_SITE_URL,
    },
  };
}

/**
 * Página do Venerável, o atual ou um anterior (Luís, 31/12/2026): a mesma ficha do pop-up da
 * Galeria de Honra, no endereço que se compartilha, e, abaixo, o que mais
 * aconteceu na Gestão ou nas Gestões que conduziu.
 */
export default async function PublicExVeneravelPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const bios = await loadPublicBiographies();
  const bio = bios.find((item) => item.slug === slug);
  if (!bio) notFound();
  // A galeria vai da Gestão mais recente à primeira; quem conduz a Loja pela
  // primeira vez ainda não está nela (índice -1) e vem antes de todos.
  const galeria = bios.filter((item) => item.gestoes.length);
  const indice = galeria.indexOf(bio);
  const [sessao, detalhes] = await Promise.all([
    loadSiteSessao(),
    Promise.all(bio.gestoes.map((item) => loadPublicGestaoDetail(item.slug))),
  ]);

  return (
    <PublicShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(personJsonLd(bio)).replace(/</g, '\\u003c'),
        }}
      />
      <section className="vl6-head vl6-ficha-cabeca">
        <div className="vl6-wrap">
          <p className="vl6-crumb">
            <Link href="/inicio">Início</Link> › <Link href="/inicio/gestoes">Gestões</Link> ›{' '}
            <Link href="/inicio/gestoes#galeria-de-honra">Galeria de Honra</Link>
          </p>
          <ExVeneravelTopo bio={bio} titulo="h1" />
        </div>
      </section>
      <section className="vl6-sec" style={{ paddingBlock: 40 }}>
        <div className="vl6-wrap" style={{ maxWidth: 860 }}>
          <ExVeneravelFicha
            bio={bio}
            anterior={galeria[indice + 1] ?? null}
            posterior={galeria[indice - 1] ?? null}
            irmaoLogado={Boolean(sessao?.liberado)}
          />
        </div>
      </section>
      {detalhes.map((detail) =>
        detail ? (
          <div key={detail.gestao.slug}>
            <PublicGestaoMaterias titulo="Palavra do Venerável" items={detail.palavras} />
            <PublicGestaoMaterias titulo="Notícias" items={detail.noticias} />
            <PublicGestaoEventos eventos={detail.eventos} />
          </div>
        ) : null,
      )}
    </PublicShell>
  );
}

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from '@/components/link';
import {
  loadPublicBiographies,
  loadPublicBiography,
} from '@/modules/public-home/lib/load-public-biographies';
import { loadPublicGestaoDetail } from '@/modules/public-home/lib/load-public-home';
import type { PublicBiographyView } from '@/modules/public-home/lib/public-biography-view';
import { ExVeneravelHistoria } from '@/modules/public-home/components/ex-veneravel-historia';
import { FotoPublica } from '@/modules/public-home/components/foto-publica';
import {
  PublicGestaoAdministracao,
  PublicGestaoEventos,
  PublicGestaoMaterias,
} from '@/modules/public-home/components/public-gestao';
import { formatPublicDate, PublicShell } from '@/modules/public-home/components/public-shell';
import { PublicShare } from '@/modules/public-home/components/public-share';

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

/** Nascimento e partida, só quando o bloco de datas foi publicado. */
function datasDe(bio: PublicBiographyView): string | null {
  if (!bio.datas) return null;
  if (bio.inMemoriam) {
    return [bio.datas.nascimento, bio.datas.falecimento].filter(Boolean).join(' · ') || null;
  }
  return bio.datas.nascimento ? `Nascido em ${bio.datas.nascimento}` : null;
}

/**
 * Página do Ex-Venerável (Luís, 31/12/2026): a história dele e a Gestão
 * que conduziu, juntas, no mesmo endereço de sempre. Quem presidiu duas
 * vezes tem as duas Gestões aqui.
 */
export default async function PublicExVeneravelPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const bios = await loadPublicBiographies();
  const indice = bios.findIndex((item) => item.slug === slug);
  const bio = bios[indice];
  if (!bio) notFound();
  const detalhes = await Promise.all(bio.gestoes.map((item) => loadPublicGestaoDetail(item.slug)));
  // A galeria vai da Gestão mais recente à primeira.
  const anterior = bios[indice + 1] ?? null;
  const posterior = bios[indice - 1] ?? null;
  const datas = datasDe(bio);
  const plural = bio.gestoes.length > 1;

  // Biografia ainda em construção: a Gestão vem antes do convite a contribuir.
  const temHistoria = bio.publicada || Boolean(bio.publicacoes?.length);
  const historia = (
    <section className="vl6-sec" style={{ paddingBlock: 40 }}>
      <div className="vl6-wrap" style={{ maxWidth: 980 }}>
        <ExVeneravelHistoria bio={bio} />
      </div>
    </section>
  );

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
          <div className="vl6-ficha-topo">
            <FotoPublica
              nome={bio.nome}
              fotoUrl={bio.fotoUrl}
              className="vl6-exv-foto vl6-ficha-foto"
              largura={800}
              prioridade
            />
            <div>
              <p className="vl6-eyebrow">Ex-Venerável Mestre</p>
              <h1 className="vl6-h1">{bio.nome}</h1>
              <p className="vl6-lead" style={{ marginTop: 14 }}>
                Conduziu a Loja na{plural ? 's Gestões' : ' Gestão'}{' '}
                {bio.gestoes.map((gestao) => gestao.nome).join(' e ')}.
              </p>
              {datas ? <p className="mt-2 text-[15px] text-[#5f5a4b]">{datas}</p> : null}
              {bio.datas?.cidadeNatal && !bio.vida ? (
                <p className="mt-1 text-[15px] text-[#5f5a4b]">
                  Natural de {bio.datas.cidadeNatal}
                </p>
              ) : null}
              {bio.inMemoriam ? (
                <span className="vl6-bio-mem">In Memoriam · Partiu para o Oriente Eterno</span>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {temHistoria ? historia : null}

      {bio.gestoes.map((item, posicao) => {
        const detail = detalhes[posicao];
        return (
          <div key={item.slug} id={`gestao-${item.slug}`} className="vl6-ancora">
            <div className="vl6-wrap vl6-ficha-gestao">
              <p className="vl6-eyebrow">A Gestão que ele conduziu</p>
              <h2 className="vl6-h2">Gestão {item.nome}</h2>
              {detail ? (
                <p className="vl6-lead" style={{ marginTop: 8 }}>
                  De {formatPublicDate(detail.gestao.periodoInicio)} a{' '}
                  {formatPublicDate(detail.gestao.periodoFim)}.{item.nota ? ` ${item.nota}` : ''}
                </p>
              ) : null}
            </div>
            {detail ? (
              <>
                <PublicGestaoAdministracao gestao={detail.gestao} />
                <PublicGestaoMaterias titulo="Palavra do Venerável" items={detail.palavras} />
                <PublicGestaoMaterias titulo="Notícias" items={detail.noticias} />
                <PublicGestaoEventos eventos={detail.eventos} />
              </>
            ) : null}
          </div>
        );
      })}

      {temHistoria ? null : historia}

      <section className="vl6-sec" style={{ paddingTop: 40 }}>
        <div className="vl6-wrap">
          <nav className="vl6-ficha-nav" aria-label="Outros Ex-Veneráveis">
            {anterior ? (
              <Link
                href={`/inicio/ex-veneraveis/${anterior.slug}`}
                className="vl6-btn vl6-btn-ghost"
              >
                ‹ {anterior.gestoes[0]!.nome}
              </Link>
            ) : null}
            <Link href="/inicio/gestoes#galeria-de-honra" className="vl6-btn">
              Galeria de Honra
            </Link>
            <Link
              href={posterior ? `/inicio/ex-veneraveis/${posterior.slug}` : '/inicio/gestao'}
              className="vl6-btn vl6-btn-ghost"
            >
              {posterior ? posterior.gestoes[0]!.nome : 'Gestão atual'} ›
            </Link>
          </nav>
          <PublicShare
            path={`/ex-veneraveis/${bio.slug}`}
            titulo={`${bio.nome} · Ex-Venerável · Verdadeira Luz nº 06`}
          />
        </div>
      </section>
    </PublicShell>
  );
}

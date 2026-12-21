import type { Metadata } from 'next';
import Link from '@/components/link';
import { notFound } from 'next/navigation';
import { PARAMACONICAS } from '@/modules/public-home/lib/institutional-content';
import { PublicShare } from '@/modules/public-home/components/public-share';
import { PublicPageHeader, PublicShell } from '@/modules/public-home/components/public-shell';

export function generateStaticParams() {
  return PARAMACONICAS.map((entidade) => ({ slug: entidade.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const entidade = PARAMACONICAS.find((item) => item.slug === slug);
  return { title: entidade ? `${entidade.nome} · Verdadeira Luz nº 06` : 'Entidades paramaçônicas' };
}

/**
 * Página própria de cada entidade paramaçônica. Sem logo redesenhado:
 * enquanto o arquivo original não chega, a página apresenta nome,
 * texto institucional e Instagram oficial informado por Luís.
 */
export default async function PublicParamaconicaPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const entidade = PARAMACONICAS.find((item) => item.slug === slug);
  if (!entidade) notFound();
  const outras = PARAMACONICAS.filter((item) => item.slug !== entidade.slug);

  return (
    <PublicShell>
      <PublicPageHeader
        crumb="Entidades paramaçônicas"
        eyebrow="Família Verdadeira Luz"
        titulo={entidade.nome}
        resumo={entidade.chamada}
      />
      <section className="vl6-sec" style={{ paddingTop: 56 }}>
        <div className="vl6-wrap" style={{ maxWidth: 900 }}>
          {entidade.logoUrl && (
            <img
              src={entidade.logoUrl}
              alt={`Logo de ${entidade.nome}`}
              width={220}
              height={220}
              style={{ width: 220, height: 'auto', marginBottom: 36 }}
            />
          )}
          <div className="vl6-texto">
            {entidade.texto.map((paragrafo) => (
              <p key={paragrafo}>{paragrafo}</p>
            ))}
          </div>
          <div className="vl6-stackM mt-10 flex flex-wrap gap-3">
            {entidade.instagramUrl && entidade.instagramHandle && (
              <a href={entidade.instagramUrl} target="_blank" rel="noreferrer" className="vl6-btn">
                Instagram {entidade.instagramHandle}
              </a>
            )}
            <Link href="/inicio/contato" className="vl6-btn vl6-btn-ghost">
              Fale com a Loja
            </Link>
          </div>
          <div className="mt-12">
            <PublicShare
              path={`/inicio/paramaconicas/${entidade.slug}`}
              titulo={`${entidade.nome} · Verdadeira Luz nº 06`}
            />
          </div>

          <h2 className="vl6-h2" style={{ marginTop: 72, marginBottom: 28, fontSize: 34 }}>
            Outras entidades
          </h2>
          <ul className="vl6-c2" style={{ listStyle: 'none', margin: 0, padding: 0, gap: 24 }}>
            {outras.map((outra) => (
              <li key={outra.slug} className="min-w-0">
                <Link href={`/inicio/paramaconicas/${outra.slug}`} className="vl6-card vl6-lift block h-full p-7">
                  <span className="vl6-h3 block">{outra.nome}</span>
                  <span className="mt-3 block text-[15px] leading-relaxed text-[#4a4c5c]">
                    {outra.chamada}
                  </span>
                  <span className="mt-5 block font-bold text-[#9a7424]">Conhecer →</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </PublicShell>
  );
}

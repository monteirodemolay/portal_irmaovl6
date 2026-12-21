import Link from '@/components/link';
import { loadPublicBiographies } from '@/modules/public-home/lib/load-public-biographies';
import type { PublicBiographyView } from '@/modules/public-home/lib/public-biography-view';
import { PublicPageHeader, PublicShell } from '@/modules/public-home/components/public-shell';
import { PublicShare } from '@/modules/public-home/components/public-share';
import {
  ExVeneraveisGallery,
  ExVeneravelBioProvider,
} from '@/modules/public-home/components/ex-veneravel-bio';

const PUBLIC_SITE_URL = 'https://www.vl6.com.br';

/** Dados estruturados de pessoa para o Google, só com o que a biografia mostra. */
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
 * Galeria de honra completa, com o pop-up da biografia de cada
 * Ex-Venerável (aprovado por Luís em 20/12/2026). Com `slug`, a mesma
 * página abre já com a biografia: é o endereço próprio de cada Irmão.
 */
export async function ExVeneraveisBody({ slug = null }: { slug?: string | null }) {
  const bios = await loadPublicBiographies();
  const aberto = slug ? (bios.find((bio) => bio.slug === slug) ?? null) : null;
  return (
    <PublicShell>
      <PublicPageHeader
        crumb="Ex-Veneráveis"
        eyebrow="Galeria de honra"
        titulo="Os Veneráveis Mestres que conduziram a Oficina"
        resumo="Cada Gestão, um elo na corrente que une o passado, o presente e o futuro da Verdadeira Luz nº 06. Toque em um Ex-Venerável para conhecer a sua história."
      />
      {aberto ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(personJsonLd(aberto)).replace(/</g, '\\u003c'),
          }}
        />
      ) : null}
      <section className="vl6-sec" style={{ paddingTop: 56 }}>
        <div className="vl6-wrap">
          <ExVeneravelBioProvider bios={bios} initialSlug={aberto?.slug ?? null} syncUrl>
            <ExVeneraveisGallery />
          </ExVeneravelBioProvider>
          <div className="mt-14 rounded-2xl p-8 text-center" style={{ background: '#ece6d6' }}>
            <p className="vl6-h3">Primeiro Venerável Mestre: Olinto Pereira de Castro (1947)</p>
            <p className="vl6-lead mx-auto" style={{ marginTop: 12, maxWidth: 680 }}>
              Todos os Veneráveis Mestres da Verdadeira Luz nº 06, com os Vigilantes de cada Gestão,
              guardados nesta galeria.
            </p>
            <div className="vl6-stackM mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/inicio/historia" className="vl6-btn">
                Ler a História →
              </Link>
              <Link href="/inicio/gestoes" className="vl6-btn vl6-btn-ghost">
                Gestões e diretorias
              </Link>
            </div>
          </div>
          <PublicShare path="/inicio/ex-veneraveis" titulo="Ex-Veneráveis · Verdadeira Luz nº 06" />
        </div>
      </section>
    </PublicShell>
  );
}

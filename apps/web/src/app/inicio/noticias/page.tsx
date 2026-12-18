import type { Metadata } from 'next';
import Link from 'next/link';
import { loadMaterias, loadSiteConteudo } from '@/modules/public-site/lib/load-site';
import { SiteShell } from '@/modules/public-site/components/site-shell';
import {
  dataCurta,
  Eyebrow,
  hrefMateria,
  NewsCard,
  PageHero,
} from '@/modules/public-site/components/parts';
import { paginaDe, Paginacao, POR_PAGINA } from '@/modules/public-site/components/materia-page';

export const metadata: Metadata = {
  title: 'Notícias',
  description: 'Sessões, eventos, ações sociais e a vida da Loja Maçônica Verdadeira Luz nº 06.',
};

export default async function SiteNoticiasPage({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string }>;
}) {
  const pagina = paginaDe((await searchParams).pagina);
  const [conteudo, lista] = await Promise.all([
    loadSiteConteudo(),
    loadMaterias('Notícias', POR_PAGINA, (pagina - 1) * POR_PAGINA),
  ]);
  const [destaque, ...resto] = pagina === 1 ? lista.itens : [null, ...lista.itens];
  return (
    <SiteShell conteudo={conteudo}>
      <PageHero
        crumb="Notícias"
        etiqueta="Acontece na Verdadeira Luz"
        titulo="Notícias"
        resumo="Sessões, eventos, ações sociais e a vida da Loja, publicadas pela Redação."
      />
      <section className="wrap sec">
        {destaque ? (
          <Link
            href={hrefMateria(destaque)}
            className="card lift"
            style={{ marginBottom: 36, padding: 0 }}
          >
            <div className="g2" style={{ gap: 0 }}>
              <div className="pic" style={{ aspectRatio: 'auto', minHeight: 260, height: '100%' }}>
                {destaque.capaUrl ? (
                  <img src={destaque.capaUrl} alt={destaque.capaAlt} />
                ) : (
                  <img className="logo" src="/inicio/brasao-loja-grande.webp" alt="" />
                )}
              </div>
              <div style={{ padding: 28, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <Eyebrow>Destaque · {dataCurta(destaque.dataPublicacao)}</Eyebrow>
                <h2 className="h2" style={{ fontSize: 32 }}>
                  {destaque.titulo}
                </h2>
                {destaque.resumo ? (
                  <p style={{ margin: 0, color: 'var(--muted)', lineHeight: 1.7 }}>
                    {destaque.resumo}
                  </p>
                ) : null}
                <span style={{ fontWeight: 800, color: 'var(--gold-t)' }}>Ler matéria →</span>
              </div>
            </div>
          </Link>
        ) : null}
        {resto.length ? (
          <div className="g3">
            {resto.map((item) => (item ? <NewsCard key={item.id} item={item} /> : null))}
          </div>
        ) : null}
        {!lista.itens.length ? <p className="lead">Nenhuma notícia por aqui no momento.</p> : null}
        <Paginacao base="/inicio/noticias" pagina={pagina} total={lista.total} />
      </section>
    </SiteShell>
  );
}

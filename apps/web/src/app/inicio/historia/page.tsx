import type { Metadata } from 'next';
import Link from 'next/link';
import { loadSiteConteudo } from '@/modules/public-site/lib/load-site';
import { SiteShell } from '@/modules/public-site/components/site-shell';
import { ShareButtons } from '@/modules/public-site/components/share-buttons';
import { Blocos, Eyebrow, PageHero } from '@/modules/public-site/components/parts';

export const revalidate = 600;

export async function generateMetadata(): Promise<Metadata> {
  const { historia } = await loadSiteConteudo();
  return { title: 'História', description: historia.resumo.slice(0, 160) };
}

export default async function SiteHistoriaPage() {
  const conteudo = await loadSiteConteudo();
  const { historia } = conteudo;
  const marcos = conteudo['linha-do-tempo'].itens.slice(0, 6);
  return (
    <SiteShell conteudo={conteudo}>
      <PageHero
        crumb="História"
        etiqueta={historia.etiqueta}
        titulo={historia.titulo}
        resumo={historia.resumo}
      >
        <ShareButtons titulo="História · Verdadeira Luz nº 06" path="/inicio/historia" />
      </PageHero>
      <section className="wrap sec">
        <div className="side">
          <aside
            className="toc"
            style={{
              gap: 14,
              padding: 22,
              background: '#fff',
              borderRadius: 14,
              border: '1px solid var(--line)',
            }}
          >
            <Eyebrow>Marcos</Eyebrow>
            {marcos.map((m) => (
              <div key={m.data} style={{ display: 'flex', gap: 12, alignItems: 'baseline' }}>
                <span
                  className="serif"
                  style={{
                    fontSize: 22,
                    fontWeight: 700,
                    color: 'var(--gold-t)',
                    width: 56,
                    flex: 'none',
                  }}
                >
                  {m.data.slice(-4)}
                </span>
                <span style={{ fontSize: 14 }}>{m.titulo || m.texto.slice(0, 40)}</span>
              </div>
            ))}
            <Link href="/inicio/linha-do-tempo" className="more" style={{ fontSize: 14 }}>
              Ver a Linha do Tempo →
            </Link>
          </aside>
          <article className="prose">
            <img
              src="/inicio/fachada-templo.webp"
              alt="Templo Maçônico Ivan Damasceno"
              style={{ maxHeight: 380, objectFit: 'cover' }}
            />
            <Blocos blocos={historia.blocos} />
            <div className="stack" style={{ marginTop: 20 }}>
              <Link href="/inicio/ex-veneraveis" className="btn solid">
                Conheça os Ex-Veneráveis
              </Link>
              <Link href="/inicio/linha-do-tempo" className="btn">
                Linha do Tempo
              </Link>
            </div>
            <ShareButtons titulo="História · Verdadeira Luz nº 06" path="/inicio/historia" />
          </article>
        </div>
      </section>
    </SiteShell>
  );
}

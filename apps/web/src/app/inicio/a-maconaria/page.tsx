import type { Metadata } from 'next';
import Link from 'next/link';
import { loadSiteConteudo } from '@/modules/public-site/lib/load-site';
import { SiteShell } from '@/modules/public-site/components/site-shell';
import { ShareButtons } from '@/modules/public-site/components/share-buttons';
import { Blocos, H2, PageHero, Sumario } from '@/modules/public-site/components/parts';

export const revalidate = 600;

export async function generateMetadata(): Promise<Metadata> {
  const { 'a-maconaria': pagina } = await loadSiteConteudo();
  const resumo = pagina.resumo || pagina.blocos.find((b) => b.tipo === 'paragrafo')?.texto || '';
  return { title: 'A Maçonaria', description: resumo.slice(0, 160) };
}

export default async function SiteMaconariaPage() {
  const conteudo = await loadSiteConteudo();
  const pagina = conteudo['a-maconaria'];
  const [primeiro, ...resto] = pagina.blocos;
  const resumo = pagina.resumo || (primeiro?.tipo === 'paragrafo' ? primeiro.texto : '');
  const blocos = !pagina.resumo && primeiro?.tipo === 'paragrafo' ? resto : pagina.blocos;
  return (
    <SiteShell conteudo={conteudo}>
      <PageHero
        crumb="A Maçonaria"
        etiqueta={pagina.etiqueta}
        titulo={pagina.titulo}
        resumo={resumo}
      >
        <ShareButtons titulo="A Maçonaria · Verdadeira Luz nº 06" path="/inicio/a-maconaria" />
      </PageHero>
      <section className="wrap sec">
        <div className="side">
          <Sumario blocos={blocos} />
          <article className="prose">
            <Blocos blocos={blocos} />
            <div
              style={{
                padding: 28,
                background: 'var(--sand)',
                borderRadius: 14,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                marginTop: 20,
              }}
            >
              <H2>Quer saber mais?</H2>
              <p>
                Conheça a trajetória da Loja ou escreva para nós. Solicitações de admissão à Ordem
                não são tratadas pelo site.
              </p>
              <div className="stack">
                <Link href="/inicio/historia" className="btn solid">
                  Nossa História
                </Link>
                <Link href="/inicio/contato" className="btn">
                  Fale com a Loja
                </Link>
              </div>
            </div>
            <ShareButtons titulo="A Maçonaria · Verdadeira Luz nº 06" path="/inicio/a-maconaria" />
          </article>
        </div>
      </section>
    </SiteShell>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { loadSiteConteudo } from '@/modules/public-site/lib/load-site';
import { SiteShell } from '@/modules/public-site/components/site-shell';
import { ShareButtons } from '@/modules/public-site/components/share-buttons';
import { PageHero } from '@/modules/public-site/components/parts';

export const revalidate = 600;

export const metadata: Metadata = {
  title: 'Linha do Tempo',
  description: 'Os marcos da Loja Maçônica Verdadeira Luz nº 06, de 1947 até hoje.',
};

export default async function SiteLinhaDoTempoPage() {
  const conteudo = await loadSiteConteudo();
  const { itens } = conteudo['linha-do-tempo'];
  return (
    <SiteShell conteudo={conteudo}>
      <PageHero
        crumb="Linha do Tempo"
        etiqueta="De 1947 até hoje"
        titulo="Linha do Tempo"
        resumo="Os marcos da Verdadeira Luz nº 06, com as datas registradas na História da Loja."
      >
        <ShareButtons
          titulo="Linha do Tempo · Verdadeira Luz nº 06"
          path="/inicio/linha-do-tempo"
        />
      </PageHero>
      <section className="narrow sec">
        <div className="tl">
          {itens.map((m) => (
            <div key={m.data + m.titulo} className="rise">
              <b className="d">{m.data}</b>
              {m.titulo ? <b className="t">{m.titulo}</b> : null}
              {m.texto ? <p>{m.texto}</p> : null}
              {m.link ? (
                <Link href={m.link} className="more" style={{ fontSize: 14 }}>
                  Ler mais →
                </Link>
              ) : null}
            </div>
          ))}
        </div>
        <div className="stack" style={{ marginTop: 10 }}>
          <Link href="/inicio/historia" className="btn solid">
            Ler a História completa
          </Link>
          <Link href="/inicio/ex-veneraveis" className="btn">
            Ex-Veneráveis
          </Link>
        </div>
      </section>
    </SiteShell>
  );
}

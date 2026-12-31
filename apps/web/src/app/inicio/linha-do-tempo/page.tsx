import type { Metadata } from 'next';
import Link from '@/components/link';
import { LINHA_DO_TEMPO } from '@/modules/public-home/lib/institutional-content';
import { PublicShare } from '@/modules/public-home/components/public-share';
import { PublicPageHeader, PublicShell } from '@/modules/public-home/components/public-shell';

export const metadata: Metadata = { title: 'Linha do Tempo · Verdadeira Luz nº 06' };

/** Linha do Tempo no modelo, com os marcos da História já existentes. */
export default function PublicLinhaDoTempoPage() {
  return (
    <PublicShell>
      <PublicPageHeader
        crumb="Linha do Tempo"
        eyebrow="De 1947 até hoje"
        titulo="Os marcos da Verdadeira Luz nº 06"
        resumo="Da fundação ao Templo Ivan Damasceno, os momentos que construíram a Oficina."
      />
      <section className="vl6-sec" style={{ paddingTop: 56 }}>
        <div className="vl6-wrap">
          <ol className="vl6-tl" style={{ margin: '0 auto', paddingTop: 0 }}>
            {LINHA_DO_TEMPO.map((marco) => (
              <li
                key={`${marco.data}-${marco.texto.slice(0, 24)}`}
                className="vl6-tl-marco"
                tabIndex={0}
                title={marco.texto}
              >
                <p className="vl6-tl-data">{marco.data}</p>
                <p className="vl6-lead" style={{ marginTop: 10, maxWidth: 760 }}>
                  {marco.texto}
                </p>
                {marco.data === '23/11/2026' && (
                  <Link
                    href="/inicio/noticias"
                    className="mt-3 inline-block font-bold text-[#9a7424]"
                  >
                    Ler a notícia →
                  </Link>
                )}
              </li>
            ))}
          </ol>
          <div className="mx-auto mt-8" style={{ maxWidth: 900 }}>
            <PublicShare
              path="/inicio/linha-do-tempo"
              titulo="Linha do Tempo · Verdadeira Luz nº 06"
            />
            <div className="vl6-stackM mt-10 flex flex-wrap gap-3">
              <Link href="/inicio/historia" className="vl6-btn">
                Ler a História completa
              </Link>
              <Link href="/inicio/gestoes#galeria-de-honra" className="vl6-btn vl6-btn-ghost">
                Ex-Veneráveis
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}

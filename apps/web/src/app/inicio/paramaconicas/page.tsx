import type { Metadata } from 'next';
import Link from '@/components/link';
import { PARAMACONICAS } from '@/modules/public-home/lib/institutional-content';
import { PublicPageHeader, PublicShell } from '@/modules/public-home/components/public-shell';

export const metadata: Metadata = { title: 'Entidades paramaçônicas · Verdadeira Luz nº 06' };

/** Entidades paramaçônicas com página própria, já nesta versão. */
export default function PublicParamaconicasPage() {
  return (
    <PublicShell>
      <PublicPageHeader
        crumb="Entidades paramaçônicas"
        eyebrow="Família Verdadeira Luz"
        titulo="Entidades paramaçônicas"
        resumo="Fraternidade Feminina, Ordem DeMolay e Filhas de Jó: a família da Oficina, presente nas ações, nas celebrações e na formação dos jovens."
      />
      <section className="vl6-sec" style={{ paddingTop: 56 }}>
        <div className="vl6-wrap">
          <ul className="vl6-c3" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {PARAMACONICAS.map((entidade) => (
              <li key={entidade.slug} className="min-w-0">
                <Link
                  href={`/inicio/paramaconicas/${entidade.slug}`}
                  className="vl6-card vl6-lift block h-full p-8"
                >
                  <span className="vl6-h2 block" style={{ fontSize: 32 }}>
                    {entidade.nome}
                  </span>
                  <span className="vl6-lead mt-4 block">{entidade.chamada}</span>
                  {entidade.instagramHandle && (
                    <span className="vl6-meta mt-6 block">{entidade.instagramHandle}</span>
                  )}
                  <span className="mt-4 block font-bold text-[#9a7424]">Conhecer →</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </PublicShell>
  );
}

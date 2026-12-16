import type { Metadata } from 'next';
import Link from 'next/link';
import { HISTORIA } from '@/modules/public-home/lib/institutional-content';
import { PublicInstitutionalText } from '@/modules/public-home/components/public-institutional';
import { PublicPageHeader, PublicShell } from '@/modules/public-home/components/public-shell';

export const metadata: Metadata = { title: 'História · Verdadeira Luz nº 06' };

const MARCOS = [
  ['1947', 'Fundação'],
  ['1951', 'Recebe o nº 06'],
  ['1978', 'Reerguimento e novo Templo'],
  ['1980', 'Utilidade Pública'],
  ['2007', 'Título de Benfeitora'],
] as const;

/** História no modelo, com o texto integral já existente e os marcos. */
export default function PublicHistoriaPage() {
  return (
    <PublicShell>
      <PublicPageHeader
        crumb="História"
        eyebrow="Fundada em 31 de julho de 1947"
        titulo="Um legado de Luz, Fraternidade e Construção Moral"
        resumo="Mais de sete décadas preservando os valores da Liberdade, Igualdade e Fraternidade em Rio Verde, Goiás."
      />
      <section className="vl6-sec" style={{ paddingTop: 56 }}>
        <div className="vl6-wrap">
          <div className="vl6-c4 mb-14" aria-label="Marcos da História">
            {MARCOS.map(([ano, texto]) => (
              <div key={ano} className="vl6-card p-6 text-center">
                <p
                  className="text-[34px] font-bold leading-none text-[#9a7424]"
                  style={{ fontFamily: "var(--font-publico-serif), 'Cormorant Garamond', serif" }}
                >
                  {ano}
                </p>
                <p className="mt-2 text-sm font-semibold text-[#13234f]">{texto}</p>
              </div>
            ))}
            <Link href="/inicio/linha-do-tempo" className="vl6-card vl6-lift block p-6 text-center">
              <p className="vl6-h3">Linha do Tempo</p>
              <p className="mt-2 font-bold text-[#9a7424]">Ver os marcos →</p>
            </Link>
          </div>
          <figure style={{ margin: '0 0 48px' }}>
            <img
              src="/inicio/hero-templo.webp"
              alt="Templo Ivan Damasceno, da Verdadeira Luz nº 06"
              width={1693}
              height={929}
              loading="lazy"
              className="w-full rounded-2xl object-cover"
              style={{ maxHeight: 480 }}
            />
          </figure>
          <PublicInstitutionalText
            blocos={HISTORIA}
            pularChamada={3}
            compartilharPath="/inicio/historia"
            compartilharTitulo="História · Verdadeira Luz nº 06"
          />
          <div className="vl6-stackM mt-16 flex flex-wrap gap-3">
            <Link href="/inicio/ex-veneraveis" className="vl6-btn">
              Conheça os Ex-Veneráveis
            </Link>
            <Link href="/inicio/linha-do-tempo" className="vl6-btn vl6-btn-ghost">
              Linha do Tempo
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}

import type { Metadata } from 'next';
import Link from '@/components/link';
import { A_MACONARIA } from '@/modules/public-home/lib/institutional-content';
import { PublicInstitutionalText } from '@/modules/public-home/components/public-institutional';
import { PublicPageHeader, PublicShell } from '@/modules/public-home/components/public-shell';

export const metadata: Metadata = { title: 'A Maçonaria · Verdadeira Luz nº 06' };

/** A Maçonaria no modelo, com o texto integral já existente no Portal. */
export default function PublicMaconariaPage() {
  return (
    <PublicShell>
      <PublicPageHeader
        crumb="A Maçonaria"
        eyebrow="Tradição, valores e construção humana"
        titulo="Uma instituição dedicada ao aperfeiçoamento do homem e da sociedade"
        resumo="O que a Maçonaria busca, como trabalha uma Loja e como a fraternidade ultrapassa as paredes do Templo."
      />
      <section className="vl6-sec" style={{ paddingTop: 56 }}>
        <div className="vl6-wrap">
          <PublicInstitutionalText
            blocos={A_MACONARIA}
            pularChamada={2}
            compartilharPath="/inicio/a-maconaria"
            compartilharTitulo="A Maçonaria · Verdadeira Luz nº 06"
          />
          <div className="mt-16 rounded-2xl p-8" style={{ background: '#ece6d6' }}>
            <h2 className="vl6-h2" style={{ fontSize: 32 }}>
              Quer saber mais?
            </h2>
            <p className="vl6-lead" style={{ marginTop: 14, maxWidth: 720 }}>
              Conheça a história da Verdadeira Luz nº 06 e fale com a Loja pelos canais
              institucionais. Solicitações de admissão à Ordem não são tratadas por este site.
            </p>
            <div className="vl6-stackM mt-7 flex flex-wrap gap-3">
              <Link href="/inicio/historia" className="vl6-btn">
                Nossa História
              </Link>
              <Link href="/inicio/contato" className="vl6-btn vl6-btn-ghost">
                Fale com a Loja
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}

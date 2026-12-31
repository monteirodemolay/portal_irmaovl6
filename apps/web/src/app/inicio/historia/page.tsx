import type { Metadata } from 'next';
import Link from '@/components/link';
import { HISTORIA } from '@/modules/public-home/lib/institutional-content';
import {
  PublicInstitutionalFigure,
  PublicInstitutionalText,
} from '@/modules/public-home/components/public-institutional';
import { loadPublicGestoes } from '@/modules/public-home/lib/load-public-home';
import { PublicPageHeader, PublicShell } from '@/modules/public-home/components/public-shell';

export const metadata: Metadata = { title: 'História · Verdadeira Luz nº 06' };

const MARCOS = [
  ['1947', 'Fundação'],
  ['1951', 'Recebe o nº 06'],
  ['1978', 'Reerguimento e novo Templo'],
  ['1980', 'Utilidade Pública'],
  ['2007', 'Título de Benfeitora'],
] as const;

const FOTO_TEMPLO =
  'https://static.wixstatic.com/media/fda302_549d4c1185fa4a548b97273312096a3e~mv2.png';

// Foto já pública de Ivan Damasceno na galeria de Ex-Veneráveis. Só é
// reserva: a foto do cadastro do Irmão tem prioridade quando responder.
const FOTO_IVAN_DAMASCENO_RESERVA =
  'https://static.wixstatic.com/media/fda302_10c65a2c21414db1a7e11ff448588851~mv2.png';

/** História no modelo, com o texto integral já existente e os marcos. */
export default async function PublicHistoriaPage() {
  const gestoes = await loadPublicGestoes();
  const ivanDamasceno = gestoes.find(
    (gestao) =>
      gestao.veneravelNome?.trim().toLowerCase() === 'ivan damasceno' && gestao.veneravelFotoUrl,
  );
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
          <PublicInstitutionalFigure
            src={FOTO_TEMPLO}
            alt="Interior do Templo Ivan Damasceno visto através das colunas, de frente para o Oriente"
            width={1280}
            height={720}
            eyebrow="Templo Maçônico"
            titulo="Ivan Damasceno"
            texto="Interior do Templo da Verdadeira Luz nº 06, visto através das colunas, de frente para o Oriente. O nome do Templo homenageia o Irmão Ivan Damasceno, ex-Venerável Mestre da Oficina nas Gestões 1991/1992 e 1994/1995."
            retratoSrc={ivanDamasceno?.veneravelFotoUrl ?? FOTO_IVAN_DAMASCENO_RESERVA}
            retratoAlt="Foto do Irmão Ivan Damasceno, ex-Venerável Mestre da Verdadeira Luz nº 06"
            retratoLegenda="Ir. Ivan Damasceno"
          />
          <PublicInstitutionalText
            blocos={HISTORIA}
            pularChamada={3}
            compartilharPath="/inicio/historia"
            compartilharTitulo="História · Verdadeira Luz nº 06"
          />
          <div className="vl6-stackM mt-16 flex flex-wrap gap-3">
            <Link href="/inicio/gestoes#galeria-de-honra" className="vl6-btn">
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

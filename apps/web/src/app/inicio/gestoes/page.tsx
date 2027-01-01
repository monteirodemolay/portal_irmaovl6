import type { Metadata } from 'next';
import Link from '@/components/link';
import { GESTAO_LEMA } from '@/modules/public-home/lib/institutional-content';
import { gestoesComMais, loadPublicGestoes } from '@/modules/public-home/lib/load-public-home';
import { loadPublicBiographies } from '@/modules/public-home/lib/load-public-biographies';
import { ligarFichas } from '@/modules/public-home/lib/public-biography-view';
import { GaleriaDeHonra } from '@/modules/public-home/components/galeria-de-honra';
import { PublicLuzes } from '@/modules/public-home/components/public-gestao';
import { PublicPageHeader, PublicShell } from '@/modules/public-home/components/public-shell';
import { PublicShare } from '@/modules/public-home/components/public-share';
import { loadSiteSessao } from '@/modules/public-home/lib/site-session';

export const metadata: Metadata = {
  title: 'Gestões e Ex-Veneráveis · Verdadeira Luz nº 06',
  description:
    'A Gestão atual e a Galeria de Honra dos Veneráveis Mestres da Loja Maçônica Verdadeira Luz nº 06, de 1947 até hoje, com a história de cada um.',
  alternates: { canonical: 'https://www.vl6.com.br/gestoes' },
};

/**
 * Entrada única de quem conduz e de quem conduziu a Loja (desenho aprovado
 * por Luís em 31/12/2026): a Gestão atual no alto e, abaixo, a Galeria de
 * Honra dos Ex-Veneráveis. Junta o que antes eram duas listas das mesmas
 * pessoas.
 */
export default async function PublicGestoesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const [gestoes, bios, sessao, comMais] = await Promise.all([
    loadPublicGestoes(),
    loadPublicBiographies(),
    loadSiteSessao(),
    gestoesComMais(),
  ]);
  const atual = gestoes.find((gestao) => gestao.vigente) ?? null;
  const galeria = bios.filter((bio) => bio.gestoes.length);

  return (
    <PublicShell>
      <PublicPageHeader
        crumb="Gestões"
        eyebrow="História da Oficina"
        titulo="Gestões"
        resumo="Quem conduz a Loja hoje e quem a conduziu desde 1947."
      />
      {atual && (
        <section className="vl6-sec" style={{ paddingTop: 40 }}>
          <div className="vl6-wrap">
            <article className="vl6-card vl6-gestao-atual">
              <div>
                {atual.logoUrl && (
                  <img
                    src={atual.logoUrl}
                    alt={`Selo da Gestão ${atual.nome}`}
                    width={150}
                    height={152}
                  />
                )}
                <p className="vl6-eyebrow">Gestão atual</p>
                <h2 className="vl6-h2">{atual.nome}</h2>
                <p className="vl6-lead">{GESTAO_LEMA}</p>
                <Link href="/inicio/gestao" className="vl6-btn">
                  Conhecer a Gestão e as Comissões
                </Link>
              </div>
              <PublicLuzes diretoria={ligarFichas(atual.diretoria, bios)} />
            </article>
          </div>
        </section>
      )}
      <section
        id="galeria-de-honra"
        className="vl6-sec vl6-ancora"
        style={{ background: '#ece6d6', paddingTop: 64 }}
      >
        <div className="vl6-wrap">
          <p className="vl6-eyebrow">Galeria de Honra</p>
          <h2 className="vl6-h2">Ex-Veneráveis Mestres</h2>
          <p className="vl6-lead" style={{ margin: '10px 0 28px', maxWidth: 680 }}>
            Cada Irmão que presidiu a Oficina tem aqui o seu retrato, a sua história e a sua Gestão.
          </p>
          <GaleriaDeHonra
            bios={galeria}
            irmaoLogado={Boolean(sessao?.liberado)}
            comMais={galeria
              .filter((bio) => bio.gestoes.some((gestao) => comMais.has(gestao.slug)))
              .map((bio) => bio.slug)}
            buscaInicial={(q ?? '').slice(0, 80)}
          />
          <PublicShare
            path="/inicio/gestoes"
            titulo="Gestões e Ex-Veneráveis · Verdadeira Luz nº 06"
          />
        </div>
      </section>
    </PublicShell>
  );
}

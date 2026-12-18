import type { Metadata } from 'next';
import Link from 'next/link';
import { loadMaterias, loadSiteConteudo } from '@/modules/public-site/lib/load-site';
import { SiteShell } from '@/modules/public-site/components/site-shell';
import { dataCurta, Eyebrow, hrefMateria, PageHero } from '@/modules/public-site/components/parts';
import { paginaDe, Paginacao, POR_PAGINA } from '@/modules/public-site/components/materia-page';

export const metadata: Metadata = {
  title: 'Palavra do Venerável',
  description: 'A mensagem semanal do Venerável Mestre da Loja Maçônica Verdadeira Luz nº 06.',
};

const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

export default async function SitePalavraPage({
  searchParams,
}: {
  searchParams: Promise<{ pagina?: string }>;
}) {
  const pagina = paginaDe((await searchParams).pagina);
  const [conteudo, lista] = await Promise.all([
    loadSiteConteudo(),
    loadMaterias('Palavra do Venerável', POR_PAGINA, (pagina - 1) * POR_PAGINA),
  ]);
  const veneravel = conteudo.gestao.cargos.find((c) => /vener[aá]vel/i.test(c.cargo));
  const [recente, ...anteriores] = pagina === 1 ? lista.itens : [null, ...lista.itens];
  return (
    <SiteShell conteudo={conteudo}>
      <PageHero
        crumb="Palavra do Venerável"
        etiqueta="Toda semana"
        titulo="Palavra do Venerável"
        resumo={`${conteudo.inicio.palavraChamada}${veneravel ? ` Pelo Venerável Mestre ${veneravel.nome}.` : ''}`}
      />
      <section className="wrap sec">
        {recente ? (
          <Link
            href={hrefMateria(recente)}
            className="lift dark"
            style={{
              display: 'block',
              borderRadius: 18,
              overflow: 'hidden',
              marginBottom: 36,
              color: '#efe6cf',
            }}
          >
            <div className="g2" style={{ gap: 0 }}>
              <img
                src={recente.capaUrl ?? '/inicio/banner-palavra-do-veneravel.webp'}
                alt={recente.capaAlt}
                style={{ width: '100%', height: '100%', objectFit: 'cover', minHeight: 240 }}
              />
              <div style={{ padding: 30, display: 'flex', flexDirection: 'column', gap: 14 }}>
                <Eyebrow light>Mais recente · {dataCurta(recente.dataPublicacao)}</Eyebrow>
                <h2 className="h2" style={{ color: '#fff' }}>
                  {recente.titulo}
                </h2>
                {recente.resumo ? (
                  <p style={{ margin: 0, lineHeight: 1.7 }}>{recente.resumo.slice(0, 220)}…</p>
                ) : null}
                <span style={{ fontWeight: 800, color: 'var(--gold-l)' }}>Ler a mensagem →</span>
              </div>
            </div>
          </Link>
        ) : null}
        {anteriores.length ? (
          <>
            <div style={{ marginBottom: 20 }}>
              <Eyebrow>Anteriores</Eyebrow>
            </div>
            <div className="g2" style={{ gap: 16, alignItems: 'stretch' }}>
              {anteriores.map((item) => {
                if (!item) return null;
                const d = item.dataPublicacao ? new Date(item.dataPublicacao) : null;
                return (
                  <Link
                    key={item.id}
                    href={hrefMateria(item)}
                    className="lift"
                    style={{
                      display: 'flex',
                      gap: 14,
                      alignItems: 'center',
                      padding: 16,
                      background: '#fff',
                      borderRadius: 14,
                      border: '1px solid var(--line)',
                    }}
                  >
                    <div
                      className="serif"
                      style={{
                        flex: 'none',
                        width: 64,
                        height: 64,
                        borderRadius: 12,
                        background: 'var(--navy)',
                        color: 'var(--gold-l)',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                      }}
                    >
                      <span style={{ fontSize: 24, lineHeight: 1 }}>
                        {d ? dataCurta(item.dataPublicacao).slice(0, 2) : '•'}
                      </span>
                      <span style={{ fontSize: 12 }}>
                        {d ? MES[Number(dataCurta(item.dataPublicacao).slice(3, 5)) - 1] : ''}
                      </span>
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div
                        className="serif"
                        style={{
                          fontSize: 21,
                          fontWeight: 700,
                          color: 'var(--navy)',
                          lineHeight: 1.2,
                        }}
                      >
                        {item.titulo}
                      </div>
                      {veneravel ? (
                        <div style={{ fontSize: 14, color: 'var(--soft)' }}>{veneravel.nome}</div>
                      ) : null}
                    </div>
                  </Link>
                );
              })}
            </div>
          </>
        ) : null}
        {!lista.itens.length ? <p className="lead">Nenhuma mensagem por aqui no momento.</p> : null}
        <Paginacao base="/inicio/palavra-do-veneravel" pagina={pagina} total={lista.total} />
        <div
          style={{
            marginTop: 30,
            padding: 24,
            background: 'var(--sand)',
            borderRadius: 14,
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <span className="serif" style={{ fontSize: 24, fontWeight: 700, color: 'var(--navy)' }}>
            Receba a Palavra toda semana
          </span>
          <a
            href={`https://www.instagram.com/${conteudo.inicio.instagram.usuario || 'lojavl6'}`}
            rel="noopener"
            target="_blank"
            className="btn solid"
          >
            Seguir no Instagram
          </a>
        </div>
      </section>
    </SiteShell>
  );
}

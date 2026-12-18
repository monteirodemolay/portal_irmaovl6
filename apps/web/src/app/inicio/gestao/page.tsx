import type { Metadata } from 'next';
import Link from 'next/link';
import { loadSiteConteudo } from '@/modules/public-site/lib/load-site';
import { SiteShell } from '@/modules/public-site/components/site-shell';
import { Eyebrow, H2, PageHero } from '@/modules/public-site/components/parts';

export const revalidate = 600;

export async function generateMetadata(): Promise<Metadata> {
  const { gestao } = await loadSiteConteudo();
  return { title: gestao.nome, description: gestao.texto.slice(0, 160) };
}

/** Gestão vigente: lema, selo e cargos publicados (só nome, cargo e retrato oficial). */
export default async function SiteGestaoPage() {
  const conteudo = await loadSiteConteudo();
  const { gestao } = conteudo;
  return (
    <SiteShell conteudo={conteudo}>
      <PageHero
        crumb={gestao.nome}
        etiqueta={gestao.nome}
        titulo={gestao.lema ? `“${gestao.lema}.”` : gestao.nome}
        resumo={`A administração que conduz a Verdadeira Luz nº 06, à frente das sessões, dos eventos e das ações da Loja.`}
      />
      <section className="wrap sec">
        <div className="g2" style={{ alignItems: 'start' }}>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <img
              className="rise"
              src="/inicio/selo-gestao-2026-2027.webp"
              alt={`Selo da ${gestao.nome}`}
              style={{ width: '100%', maxWidth: 320 }}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Eyebrow>O lema</Eyebrow>
            <H2>Fortalecer os laços entre os Irmãos e suas famílias</H2>
            <p style={{ margin: 0, lineHeight: 1.8, color: 'var(--muted)' }}>{gestao.texto}</p>
            <Link href="/inicio/palavra-do-veneravel" className="more">
              Leia a Palavra do Venerável →
            </Link>
          </div>
        </div>
      </section>
      {gestao.cargos.length ? (
        <section style={{ background: 'var(--sand)' }}>
          <div className="wrap sec">
            <div style={{ marginBottom: 28 }}>
              <Eyebrow>Administração</Eyebrow>
              <H2>As Luzes da Loja</H2>
            </div>
            <div className="g3">
              {gestao.cargos.map((c) => (
                <div key={c.cargo + c.nome} className="person lift">
                  {c.fotoUrl ? (
                    <img className="ph" src={c.fotoUrl} alt={c.nome} loading="lazy" />
                  ) : (
                    <div className="ph" aria-hidden="true">
                      <img
                        src="/inicio/brasao-loja.webp"
                        alt=""
                        width={72}
                        height={72}
                        style={{ opacity: 0.55 }}
                      />
                    </div>
                  )}
                  <b>{c.nome}</b>
                  <span>{c.cargo}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}
      <section className="wrap sec">
        <div className="g3">
          <Link href="/inicio/ex-veneraveis" className="tile lift">
            <b>Ex-Veneráveis</b>
            <span>As gestões que vieram antes →</span>
          </Link>
          <Link href="/inicio/historia" className="tile lift">
            <b>Nossa História</b>
            <span>Desde 1947 →</span>
          </Link>
          <Link href="/inicio/noticias" className="tile lift">
            <b>Notícias da Gestão</b>
            <span>O que a Loja tem feito →</span>
          </Link>
        </div>
      </section>
    </SiteShell>
  );
}

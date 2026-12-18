import type { Metadata } from 'next';
import Link from 'next/link';
import { loadSiteConteudo } from '@/modules/public-site/lib/load-site';
import { SiteShell } from '@/modules/public-site/components/site-shell';
import { PageHero } from '@/modules/public-site/components/parts';

export const revalidate = 600;

export const metadata: Metadata = {
  title: 'Ex-Veneráveis',
  description: 'Os Veneráveis Mestres que conduziram a Loja Maçônica Verdadeira Luz nº 06.',
};

export default async function SiteExVeneraveisPage() {
  const conteudo = await loadSiteConteudo();
  const pagina = conteudo['ex-veneraveis'];
  return (
    <SiteShell conteudo={conteudo}>
      <PageHero
        crumb="Ex-Veneráveis"
        etiqueta="Galeria de honra"
        titulo="Os Veneráveis Mestres que conduziram a Oficina"
        resumo="Cada gestão tornou-se um elo na corrente que une o passado, o presente e o futuro da Verdadeira Luz nº 06."
      />
      <section className="wrap sec">
        <div className="g6">
          {pagina.itens.map((vm) => (
            <div key={vm.gestao + vm.nome} className="vm lift">
              <div className="ph">
                {vm.fotoUrl ? <img src={vm.fotoUrl} alt={vm.nome} loading="lazy" /> : null}
              </div>
              <div className="t">
                {vm.gestao ? <small>GESTÃO {vm.gestao}</small> : null}
                <b>{vm.nome}</b>
                {vm.observacao ? (
                  <small
                    style={{
                      display: 'block',
                      marginTop: 4,
                      letterSpacing: 0,
                      fontWeight: 600,
                      color: 'var(--soft)',
                    }}
                  >
                    {vm.observacao}
                  </small>
                ) : null}
              </div>
            </div>
          ))}
        </div>
        <div
          style={{
            marginTop: 40,
            padding: 26,
            background: 'var(--sand)',
            borderRadius: 14,
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 16,
          }}
        >
          {pagina.nota ? (
            <span className="serif" style={{ fontSize: 24, fontWeight: 700, color: 'var(--navy)' }}>
              {pagina.nota}
            </span>
          ) : null}
          <Link href="/inicio/historia" className="more">
            Ler a História →
          </Link>
        </div>
      </section>
    </SiteShell>
  );
}

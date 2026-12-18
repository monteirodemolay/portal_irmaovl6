import type { Metadata } from 'next';
import { loadSiteConteudo } from '@/modules/public-site/lib/load-site';
import { SiteShell } from '@/modules/public-site/components/site-shell';
import { EntidadeCard, PageHero } from '@/modules/public-site/components/parts';

export const revalidate = 600;

export const metadata: Metadata = {
  title: 'Família Verdadeira Luz',
  description:
    'Fraternidade Feminina, DeMolay e Filhas de Jó ligados à Loja Maçônica Verdadeira Luz nº 06.',
};

export default async function SiteEntidadesPage() {
  const conteudo = await loadSiteConteudo();
  const { entidades } = conteudo;
  return (
    <SiteShell conteudo={conteudo}>
      <PageHero
        crumb="Família Verdadeira Luz"
        etiqueta="Entidades paramaçônicas"
        titulo="Família Verdadeira Luz"
        resumo={entidades.resumo}
      />
      <section className="wrap sec">
        <div className="g3">
          {entidades.itens.map((e) => (
            <EntidadeCard key={e.nome} entidade={e} completo />
          ))}
        </div>
      </section>
    </SiteShell>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { loadPublicGestoes } from '@/modules/public-home/lib/load-public-home';
import { PublicPageHeader, PublicShell } from '@/modules/public-home/components/public-shell';
import { PublicShare } from '@/modules/public-home/components/public-share';

export const metadata: Metadata = { title: 'Ex-Veneráveis · Verdadeira Luz nº 06' };

/**
 * Galeria de honra completa: todos os ex-Veneráveis cadastrados, da
 * Gestão mais recente à primeira (1947), interligados com o banco e a
 * nominata histórica. Foto só a já pública; sem foto, brasão da Loja.
 * Cada cartão abre a página própria da Gestão, com seus Vigilantes.
 */
export default async function PublicExVeneraveisPage() {
  const gestoes = (await loadPublicGestoes()).filter(
    (gestao) => !gestao.vigente && gestao.veneravelNome,
  );

  return (
    <PublicShell>
      <PublicPageHeader
        crumb="Ex-Veneráveis"
        eyebrow="Galeria de honra"
        titulo="Os Veneráveis Mestres que conduziram a Oficina"
        resumo="Cada Gestão, um elo na corrente que une o passado, o presente e o futuro da Verdadeira Luz nº 06."
      />
      <section className="vl6-sec" style={{ paddingTop: 56 }}>
        <div className="vl6-wrap">
          <ul className="vl6-c6" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {gestoes.map((gestao) => {
              const item = { gestao: gestao.nome, nome: gestao.veneravelNome!, nota: gestao.nota };
              const foto = gestao.veneravelFotoUrl;
              const vigilantes = gestao.diretoria.filter((seat) => seat.cargo.includes('vigilante'));
              const href = `/inicio/gestoes/${gestao.slug}`;
              return (
                <li key={gestao.id} className="vl6-card vl6-lift min-w-0 overflow-hidden">
                  <Link href={href} className="block" aria-label={`Abrir a página da Gestão ${item.gestao}`}>
                  {foto ? (
                    <img src={foto} alt={`Foto de ${item.nome}`} loading="lazy" className="vl6-retrato vl6-retrato-inteiro" />
                  ) : (
                    <span className="flex aspect-[3/4] items-center justify-center bg-[#ece6d6] p-8">
                      <img src="https://static.wixstatic.com/media/fda302_c9050d7319d847b5a58c309b3bd08502~mv2.webp" alt="" width={100} height={100} style={{ width: 100, height: 'auto' }} />
                    </span>
                  )}
                  <span className="block p-5 text-center">
                    <span className="vl6-meta block">Gestão {item.gestao}</span>
                    <span className="vl6-h3 mt-2 block" style={{ fontSize: 19 }}>
                      {item.nome}
                    </span>
                    {item.nota && (
                      <span className="mt-2 block text-[13px] leading-snug text-[#6b6656]">
                        {item.nota}
                      </span>
                    )}
                    {vigilantes.length > 0 && (
                      <span className="mt-2 block text-[13px] leading-snug text-[#6b6656]">
                        {vigilantes.map((seat) => `${seat.cargoLabel}: ${seat.nome}`).join(' · ')}
                      </span>
                    )}
                    <span className="mt-3 block text-[13px] font-bold text-[#9a7424]">
                      Abrir a Gestão →
                    </span>
                  </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="mt-14 rounded-2xl p-8 text-center" style={{ background: '#ece6d6' }}>
            <p className="vl6-h3">Primeiro Venerável Mestre: Olinto Pereira de Castro (1947)</p>
            <p className="vl6-lead mx-auto" style={{ marginTop: 12, maxWidth: 680 }}>
              Todos os Veneráveis Mestres da Verdadeira Luz nº 06, com os Vigilantes de
              cada Gestão, guardados nesta galeria.
            </p>
            <div className="vl6-stackM mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/inicio/historia" className="vl6-btn">
                Ler a História →
              </Link>
              <Link href="/inicio/gestoes" className="vl6-btn vl6-btn-ghost">
                Gestões e diretorias
              </Link>
            </div>
          </div>
          <PublicShare path="/inicio/ex-veneraveis" titulo="Ex-Veneráveis · Verdadeira Luz nº 06" />
        </div>
      </section>
    </PublicShell>
  );
}

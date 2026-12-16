import type { Metadata } from 'next';
import Link from 'next/link';
import { EX_VENERAVEIS_GESTOES } from '@/modules/public-home/lib/institutional-content';
import { loadPublicGestoes } from '@/modules/public-home/lib/load-public-home';
import { PublicPageHeader, PublicShell } from '@/modules/public-home/components/public-shell';

export const metadata: Metadata = { title: 'Ex-Veneráveis · Verdadeira Luz nº 06' };

function normalizar(nome: string): string {
  return nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Galeria de honra no modelo. Nomes e Gestões são a lista já aprovada;
 * a foto de cada ex-Venerável só aparece quando já está pública no CDN
 * do Wix no cadastro existente, senão entra o brasão da Loja, sem
 * redesenho. Gestões anteriores a 2009 ficam como estão.
 */
export default async function PublicExVeneraveisPage() {
  const gestoes = await loadPublicGestoes();
  const fotoPorNome = new Map<string, string>();
  const slugPorGestaoNome = new Map<string, string>();
  for (const gestao of gestoes) {
    const veneravel = gestao.diretoria.find((seat) => seat.cargo === 'veneravel_mestre');
    if (veneravel?.fotoUrl) fotoPorNome.set(normalizar(veneravel.nome), veneravel.fotoUrl);
    if (gestao.veneravelNome) {
      slugPorGestaoNome.set(`${gestao.nome}-${normalizar(gestao.veneravelNome)}`, gestao.slug);
    }
  }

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
            {EX_VENERAVEIS_GESTOES.map((item) => {
              const foto = fotoPorNome.get(normalizar(item.nome));
              const slug = slugPorGestaoNome.get(`${item.gestao}-${normalizar(item.nome)}`);
              const href = slug ? `/inicio/gestoes/${slug}` : '/inicio/gestoes';
              return (
                <li key={`${item.gestao}-${item.nome}`} className="vl6-card vl6-lift min-w-0 overflow-hidden">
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
              As Gestões de 1947 a 2009 serão completadas com o arquivo da Loja. Até lá, a
              galeria fica como está, sem nomes inventados.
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
        </div>
      </section>
    </PublicShell>
  );
}

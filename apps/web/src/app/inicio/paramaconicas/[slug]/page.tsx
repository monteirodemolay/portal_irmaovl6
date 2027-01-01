import type { Metadata } from 'next';
import Link from '@/components/link';
import { notFound } from 'next/navigation';
import {
  loadAgendaDaParamaconica,
  loadParamaconicas,
} from '@/modules/public-home/lib/load-paramaconicas';
import { formatPublicDate } from '@/modules/public-home/lib/public-date';
import { PublicShare } from '@/modules/public-home/components/public-share';
import { PublicPageHeader, PublicShell } from '@/modules/public-home/components/public-shell';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const entidade = (await loadParamaconicas()).find((item) => item.slug === slug);
  return {
    title: entidade ? `${entidade.nome} · Verdadeira Luz nº 06` : 'Entidades paramaçônicas',
  };
}

/**
 * Página própria de cada entidade paramaçônica, escrita na ficha da Gestão
 * (01/01/2027). Traz os próximos eventos públicos ligados à entidade e nunca
 * mostra integrantes, porque muitos são menores de idade.
 */
export default async function PublicParamaconicaPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const entidades = await loadParamaconicas();
  const entidade = entidades.find((item) => item.slug === slug);
  if (!entidade) notFound();
  const agenda = await loadAgendaDaParamaconica(entidade.entityId);
  const outras = entidades.filter((item) => item.slug !== entidade.slug);

  return (
    <PublicShell>
      <PublicPageHeader
        crumb="Entidades paramaçônicas"
        eyebrow="Família Verdadeira Luz"
        titulo={entidade.nome}
        resumo={entidade.chamada}
      />
      <section className="vl6-sec" style={{ paddingTop: 56 }}>
        <div className="vl6-wrap" style={{ maxWidth: 900 }}>
          {entidade.brasaoUrl && (
            <img
              src={entidade.brasaoUrl}
              alt={`Brasão de ${entidade.nome}`}
              width={160}
              height={160}
              style={{ width: 160, height: 160, objectFit: 'contain', marginBottom: 32 }}
            />
          )}
          <div className="vl6-texto">
            {entidade.texto.map((paragrafo) => (
              <p key={paragrafo}>{paragrafo}</p>
            ))}
          </div>
          {agenda.length > 0 && (
            <div className="mt-12">
              <h2 className="vl6-h2" style={{ marginBottom: 20, fontSize: 34 }}>
                Próximos eventos
              </h2>
              <ul className="vl6-c2" style={{ listStyle: 'none', margin: 0, padding: 0, gap: 24 }}>
                {agenda.map((evento) => (
                  <li
                    key={`${evento.dataInicio}-${evento.titulo}`}
                    className="vl6-card min-w-0 p-7"
                  >
                    <p className="vl6-meta">{formatPublicDate(evento.dataInicio)}</p>
                    <p className="vl6-h3 mt-2.5">{evento.titulo}</p>
                    {evento.local && (
                      <p className="mt-2 text-[15px] text-[#4a4c5c]">{evento.local}</p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="vl6-stackM mt-10 flex flex-wrap gap-3">
            {entidade.instagramUrl && entidade.instagramHandle && (
              <a href={entidade.instagramUrl} target="_blank" rel="noreferrer" className="vl6-btn">
                Instagram {entidade.instagramHandle}
              </a>
            )}
            <Link href="/inicio/contato" className="vl6-btn vl6-btn-ghost">
              Fale com a Loja
            </Link>
          </div>
          <div className="mt-12">
            <PublicShare
              path={`/inicio/paramaconicas/${entidade.slug}`}
              titulo={`${entidade.nome} · Verdadeira Luz nº 06`}
            />
          </div>

          {outras.length > 0 && (
            <h2 className="vl6-h2" style={{ marginTop: 72, marginBottom: 28, fontSize: 34 }}>
              Outras entidades
            </h2>
          )}
          <ul className="vl6-c2" style={{ listStyle: 'none', margin: 0, padding: 0, gap: 24 }}>
            {outras.map((outra) => (
              <li key={outra.slug} className="min-w-0">
                <Link
                  href={`/inicio/paramaconicas/${outra.slug}`}
                  className="vl6-card vl6-lift block h-full p-7"
                >
                  <span className="vl6-h3 block">{outra.nome}</span>
                  <span className="mt-3 block text-[15px] leading-relaxed text-[#4a4c5c]">
                    {outra.chamada}
                  </span>
                  <span className="mt-5 block font-bold text-[#9a7424]">Conhecer →</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </PublicShell>
  );
}

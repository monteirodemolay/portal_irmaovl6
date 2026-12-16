import type { Metadata } from 'next';
import Link from 'next/link';
import { loadPublicHome } from '@/modules/public-home/lib/load-public-home';
import { CONTATO } from '@/modules/public-home/lib/institutional-content';
import {
  formatPublicDate,
  formatPublicRelative,
  PublicSectionTitle,
  PublicShell,
} from '@/modules/public-home/components/public-shell';
import { PublicNewsPager } from '@/modules/public-home/components/public-news-pager';

export const metadata: Metadata = {
  title: 'Portal VL6 · Loja Maçônica Verdadeira Luz nº 6',
  description:
    'Página pública da Loja Maçônica Verdadeira Luz nº 6, de Rio Verde/GO, jurisdicionada à Grande Loja Maçônica do Estado de Goiás.',
};

/**
 * Início público servido pelo Portal, copiado da tela inicial do
 * vl6.com.br (prints de Luís, 15/12/2026), na mesma ordem: foto da Loja
 * com a curva dourada e o selo da Gestão, faixa de jurisdição, "Acontece
 * na Verdadeira Luz" com as notícias do banco do Portal, banner da Palavra
 * do Venerável, Instagram e rodapé. Agenda pública e galeria aprovada,
 * que o site atual não tem, só aparecem quando houver itens.
 */
export default async function PublicHomePage() {
  const data = await loadPublicHome();
  const palavra = data.palavras[0] ?? null;
  const now = new Date();
  const noticias = data.noticias.map((item) => ({
    slug: item.slug,
    href: item.href,
    titulo: item.titulo,
    imagemCapaUrl: item.imagemCapaUrl,
    quando: formatPublicRelative(item.dataPublicacao, now),
  }));

  return (
    <PublicShell bleed>
      <section aria-label="Loja Maçônica Verdadeira Luz nº 6" className="relative bg-[#0b1f4d]">
        <img
          src="/inicio/hero-templo.webp"
          alt="Fachada azul do Templo da Loja Maçônica Verdadeira Luz nº 6, em Rio Verde"
          width={1693}
          height={929}
          fetchPriority="high"
          className="block aspect-[4/5] w-full object-cover object-[64%_center] sm:aspect-[1693/929] sm:object-center"
        />
        <img
          src="/inicio/selo-gestao-2026-2027.webp"
          alt="Gestão 2026/2027, Fortalecendo Laços, Construindo o Futuro"
          width={440}
          height={447}
          className="absolute left-[2.5%] top-1/2 w-[29%] max-w-[260px] -translate-y-1/2 drop-shadow-lg sm:left-[5%] sm:w-[17%]"
        />
      </section>

      <section className="bg-[#e4e4e4] px-5 py-5 text-center">
        <p className="mx-auto max-w-3xl text-lg uppercase leading-snug tracking-[0.32em] text-[#5d5d61] sm:text-xl">
          Jurisdicionada à Grande Loja Maçônica do Estado de Goiás
        </p>
      </section>

      <section className="bg-[#f4efe6] px-5 pb-12 pt-8 sm:px-8">
        <div className="mx-auto max-w-3xl">
          <PublicSectionTitle>Acontece na Verdadeira Luz</PublicSectionTitle>
          {noticias.length > 0 ? (
            <PublicNewsPager items={noticias} />
          ) : (
            <p className="mt-8 text-center text-base text-[#5d5d61]">
              As notícias voltam a aparecer aqui em instantes.{' '}
              <Link href="/inicio/noticias" className="font-semibold underline">
                Ver todas as notícias
              </Link>
            </p>
          )}
        </div>
      </section>

      <section className="bg-[#f4efe6] px-5 pb-10 sm:px-8">
        <Link
          href={palavra?.href ?? '/inicio/palavra-do-veneravel'}
          aria-label={palavra ? `Palavra do Venerável: ${palavra.titulo}` : 'Palavra do Venerável'}
          className="mx-auto block max-w-3xl border border-[#d9d2c4] bg-white p-1.5 shadow-sm"
        >
          <img
            src="/inicio/banner-palavra-do-veneravel.webp"
            alt="Palavra do Venerável: reflexão, orientação e fraternidade para o fortalecimento da nossa Oficina. Dino Moraes de Sousa, Venerável Mestre, Gestão 2026/2027"
            width={1400}
            height={812}
            loading="lazy"
            className="block w-full"
          />
        </Link>
        {palavra && (
          <p className="mx-auto mt-3 max-w-3xl text-center text-sm text-[#5d5d61]">
            Mais recente: {palavra.titulo}
          </p>
        )}
      </section>

      {data.agenda.length > 0 && (
        <section className="bg-white px-5 py-12 sm:px-8">
          <div className="mx-auto max-w-3xl">
            <PublicSectionTitle>Agenda</PublicSectionTitle>
            <ul className="mt-8 flex flex-col gap-6">
              {data.agenda.map((evento) => (
                <li
                  key={`${evento.titulo}-${evento.dataInicio}`}
                  className="border-l-2 border-[#c9a54a] pl-4"
                >
                  <p className="text-sm font-semibold uppercase tracking-wide text-[#8a6d1f]">
                    {formatPublicDate(evento.dataInicio)}
                  </p>
                  <p className="text-lg font-semibold">{evento.titulo}</p>
                  <p className="text-[#5d5d61]">{evento.local}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {data.galeria.length > 0 && (
        <section className="bg-white px-5 pb-12 sm:px-8">
          <div className="mx-auto max-w-4xl">
            <PublicSectionTitle>Galeria</PublicSectionTitle>
            <div className="mt-8 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {data.galeria.map((foto) => (
                <img
                  key={foto.id}
                  src={foto.src}
                  alt={foto.altText}
                  loading="lazy"
                  className="aspect-square w-full object-cover"
                />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="bg-[#0b1f4d] px-5 py-14 text-center text-white">
        <h2 className="text-2xl font-semibold uppercase tracking-[0.22em] sm:text-3xl">
          Instagram
        </h2>
        <a
          href={CONTATO.instagram}
          target="_blank"
          rel="noreferrer"
          className="mt-8 inline-flex min-h-12 items-center gap-3 border border-white/60 px-6 text-base font-semibold uppercase tracking-[0.14em] hover:bg-white/10"
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6 fill-none stroke-white" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="5" strokeWidth="2" />
            <circle cx="12" cy="12" r="4" strokeWidth="2" />
            <circle cx="17.5" cy="6.5" r="1" className="fill-white" stroke="none" />
          </svg>
          @lojavl6
        </a>
      </section>
    </PublicShell>
  );
}

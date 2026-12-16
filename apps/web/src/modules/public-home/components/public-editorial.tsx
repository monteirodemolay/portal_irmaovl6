import Link from 'next/link';
import type { PublicEditorialItem } from '../lib/public-home';
import { formatPublicDate, PublicPageTitle } from './public-shell';

/** Lista de Notícias ou Palavras no padrão do blog do vl6.com.br. */
export function PublicEditorialList({
  titulo,
  descricao,
  items,
  legacyUrl,
  legacyLabel,
}: {
  titulo: string;
  descricao: string;
  items: PublicEditorialItem[];
  legacyUrl: string;
  legacyLabel: string;
}) {
  return (
    <section>
      <PublicPageTitle>{titulo}</PublicPageTitle>
      <p className="mx-auto mt-4 max-w-2xl text-center leading-relaxed text-[#5d5d61]">
        {descricao}
      </p>
      {items.length === 0 ? (
        <p className="mt-10 text-center text-sm leading-6 text-[#5d5d61]">
          Nada para mostrar neste momento. O arquivo continua no{' '}
          <a href={legacyUrl} target="_blank" rel="noreferrer" className="font-bold underline">
            {legacyLabel}
          </a>
          .
        </p>
      ) : (
        <ul className="mt-10 grid min-w-0 grid-cols-1 gap-8 sm:grid-cols-2">
          {items.map((item) => (
            <li key={item.slug} className="min-w-0">
              <Link href={item.href} className="group block border border-[#e4e0d6] bg-white">
                <span className="block aspect-[4/3] overflow-hidden bg-[#0b1f4d]">
                  {item.imagemCapaUrl && (
                    <img
                      src={item.imagemCapaUrl}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover transition group-hover:scale-[1.02]"
                    />
                  )}
                </span>
                <span className="block p-5">
                  <span className="block text-sm text-[#5d5d61]">
                    {formatPublicDate(item.dataPublicacao)}
                  </span>
                  <span className="mt-1 block break-words text-xl font-semibold leading-snug group-hover:underline">
                    {item.titulo}
                  </span>
                  <span className="mt-2 line-clamp-3 block text-[15px] leading-6 text-[#5d5d61]">
                    {item.excerpt}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Leitura de uma matéria, no padrão de post do vl6.com.br. */
export function PublicEditorialDetail({
  item,
  conteudoHtml,
  voltarHref,
  voltarLabel,
}: {
  item: PublicEditorialItem;
  conteudoHtml: string;
  voltarHref: string;
  voltarLabel: string;
}) {
  return (
    <article className="mx-auto w-full min-w-0 max-w-3xl">
      <Link
        href={voltarHref}
        className="inline-flex min-h-11 items-center text-sm font-semibold text-[#5d5d61] hover:underline"
      >
        ← {voltarLabel}
      </Link>
      <p className="mt-2 text-sm text-[#5d5d61]">
        {item.categoria} · {formatPublicDate(item.dataPublicacao)}
      </p>
      <h1 className="mt-2 break-words text-3xl font-semibold leading-tight sm:text-4xl">
        {item.titulo}
      </h1>
      {item.subtitulo && (
        <p
          className="mt-4 text-xl italic leading-relaxed text-[#5d5d61]"
          style={{ fontFamily: 'var(--font-publico-serif), "EB Garamond", serif' }}
        >
          {item.subtitulo}
        </p>
      )}
      <div
        className="prose prose-slate prose-img:mx-auto mt-8 max-w-none break-words text-[17px] leading-[1.75]"
        dangerouslySetInnerHTML={{ __html: conteudoHtml }}
      />
      <div className="mt-12 border-t border-[#e4e0d6] pt-6">
        <Link
          href={voltarHref}
          className="inline-flex min-h-11 items-center border border-[#303132] px-5 text-sm font-semibold uppercase tracking-[0.12em] hover:bg-[#303132] hover:text-white"
        >
          {voltarLabel}
        </Link>
      </div>
    </article>
  );
}

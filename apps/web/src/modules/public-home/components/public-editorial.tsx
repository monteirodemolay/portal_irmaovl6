import Link from 'next/link';
import type { PublicEditorialItem } from '../lib/public-home';
import { formatPublicDate } from './public-shell';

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
      <p className="vl6-eyebrow">Portal VL6</p>
      <h1 className="font-display mt-1 break-words text-4xl font-semibold leading-tight">{titulo}</h1>
      <p className="text-muted mt-2 max-w-2xl leading-relaxed">{descricao}</p>
      {items.length === 0 ? (
        <p className="text-muted mt-6 text-sm leading-6">
          Nada publicado aqui ainda. O arquivo atual continua no{' '}
          <a href={legacyUrl} target="_blank" rel="noreferrer" className="font-bold underline">
            {legacyLabel}
          </a>
          .
        </p>
      ) : (
        <div className="mt-6 grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
          {items.map((item) => (
            <Link
              key={item.slug}
              href={item.href}
              className="group border-border bg-surface min-w-0 overflow-hidden rounded-3xl border shadow-sm"
            >
              {item.imagemCapaUrl && (
                <img src={item.imagemCapaUrl} alt="" className="h-44 w-full object-cover" />
              )}
              <div className="p-5">
                <p className="text-muted text-xs">{formatPublicDate(item.dataPublicacao)}</p>
                <h2 className="font-display mt-1 break-words text-xl font-semibold leading-snug group-hover:underline">
                  {item.titulo}
                </h2>
                <p className="text-muted mt-2 line-clamp-3 text-sm leading-6">{item.excerpt}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
      <div className="mt-6">
        <a
          href={legacyUrl}
          target="_blank"
          rel="noreferrer"
          className="border-border bg-surface text-foreground inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-bold"
        >
          {legacyLabel}
        </a>
      </div>
    </section>
  );
}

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
      <Link href={voltarHref} className="text-primary inline-flex min-h-11 items-center text-sm font-bold">
        ← {voltarLabel}
      </Link>
      <p className="vl6-eyebrow mt-2">{item.categoria}</p>
      <h1 className="font-display mt-1 break-words text-4xl font-semibold leading-tight">
        {item.titulo}
      </h1>
      {item.subtitulo && <p className="text-muted mt-3 text-lg italic leading-relaxed">{item.subtitulo}</p>}
      <p className="text-muted mt-3 text-sm">{formatPublicDate(item.dataPublicacao)}</p>
      {item.imagemCapaUrl && (
        <img
          src={item.imagemCapaUrl}
          alt={item.titulo}
          className="mt-6 max-h-[520px] w-full rounded-3xl object-cover"
        />
      )}
      <div
        className="prose prose-slate prose-headings:font-display prose-img:rounded-2xl mt-8 max-w-none break-words"
        dangerouslySetInnerHTML={{ __html: conteudoHtml }}
      />
      <div className="border-border mt-10 flex flex-wrap gap-2 border-t pt-6">
        <Link
          href={voltarHref}
          className="border-border bg-surface text-foreground inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-bold"
        >
          {voltarLabel}
        </Link>
        <a
          href={item.legacyWixUrl}
          target="_blank"
          rel="noreferrer"
          className="border-border bg-surface text-foreground inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-bold"
        >
          No site atual (vl6.com.br)
        </a>
      </div>
    </article>
  );
}

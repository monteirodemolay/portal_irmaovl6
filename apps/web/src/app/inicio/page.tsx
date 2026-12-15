import type { Metadata } from 'next';
import Link from 'next/link';
import { loadPublicHome } from '@/modules/public-home/lib/load-public-home';
import { formatPublicDate, PublicShell } from '@/modules/public-home/components/public-shell';

export const metadata: Metadata = {
  title: 'Portal VL6 · Loja Maçônica Verdadeira Luz nº 6',
  description:
    'Página pública da Loja Maçônica Verdadeira Luz nº 6, de Rio Verde/GO: notícias, Palavra do Venerável, agenda pública e Gestões.',
};

/**
 * Página inicial pública nova, servida pelo Portal do Irmão e alimentada
 * pelos dados já cadastrados no banco do Portal (Gestão vigente, Notícias,
 * Palavra, agenda pública e galeria aprovada), só com campos públicos.
 * O vl6.com.br no Wix continua no ar como reserva até Luís aprovar o corte.
 */
export default async function PublicHomePage() {
  const data = await loadPublicHome();
  const gestao = data.gestaoVigente;
  const palavra = data.palavras[0] ?? null;
  const [noticiaPrincipal, ...outrasNoticias] = data.noticias;

  return (
    <PublicShell
      tenantNome={data.tenantNome}
      brasaoUrl={data.brasaoUrl}
      gestaoNome={gestao?.nome ?? null}
    >
      <section className="bg-primary-dark relative overflow-hidden rounded-3xl text-white shadow-sm">
        {data.heroPhotoUrl && (
          <img
            src={data.heroPhotoUrl}
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
        )}
        <div className="relative flex min-w-0 flex-col gap-4 p-5 sm:p-8">
          <p className="text-accent text-[11px] font-extrabold uppercase tracking-[0.18em]">
            Jurisdicionada à Grande Loja Maçônica do Estado de Goiás
          </p>
          <h1 className="font-display max-w-3xl text-balance text-4xl font-semibold leading-tight sm:text-5xl">
            {data.tenantNome}
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-white/80">
            “Fortalecendo Laços, Construindo o Futuro” — notícias, Palavra do Venerável, agenda
            pública e memória da Loja em um só lugar.
          </p>
          {gestao && (
            <div className="border-accent/35 w-full min-w-0 max-w-xl rounded-3xl border bg-white/10 p-4 backdrop-blur-md">
              <p className="text-accent text-[11px] font-extrabold uppercase tracking-[0.16em]">
                Gestão {gestao.nome}
              </p>
              {gestao.veneravelNome && (
                <p className="mt-1 min-w-0">
                  <span className="text-accent block text-[10px] font-bold uppercase tracking-wide">
                    Venerável Mestre
                  </span>
                  <span className="font-display block break-words text-2xl font-semibold leading-tight">
                    {gestao.veneravelNome}
                  </span>
                </p>
              )}
              <Link
                href="/inicio/gestoes"
                className="bg-accent text-primary-dark mt-3 inline-flex min-h-11 items-center rounded-full px-4 text-sm font-extrabold"
              >
                Ver Gestões e ex-Veneráveis
              </Link>
            </div>
          )}
        </div>
        <div className="bg-accent relative h-1 w-full" aria-hidden="true" />
      </section>

      {palavra && (
        <section className="border-border bg-surface border-l-accent mt-6 rounded-3xl border border-l-4 p-5 shadow-sm sm:p-6">
          <p className="vl6-eyebrow">Palavra do Venerável</p>
          <h2 className="font-display mt-1 break-words text-2xl font-semibold leading-tight">
            {palavra.titulo}
          </h2>
          {palavra.subtitulo && <p className="text-muted mt-2 italic">{palavra.subtitulo}</p>}
          <p className="text-muted mt-2 text-sm">{formatPublicDate(palavra.dataPublicacao)}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href={palavra.href}
              className="bg-primary inline-flex min-h-11 items-center rounded-full px-5 text-sm font-bold text-white"
            >
              Ler a palavra
            </Link>
            <Link
              href="/inicio/palavra-do-veneravel"
              className="border-border bg-surface text-foreground inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-bold"
            >
              Palavras anteriores
            </Link>
          </div>
        </section>
      )}

      <section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="vl6-eyebrow">Notícias</p>
            <h2 className="font-display text-3xl font-semibold">Acontece na Verdadeira Luz</h2>
          </div>
          <Link
            href="/inicio/noticias"
            className="border-border bg-surface text-foreground inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-bold"
          >
            Mais notícias
          </Link>
        </div>

        {noticiaPrincipal ? (
          <div className="mt-4 grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
            <Link
              href={noticiaPrincipal.href}
              className="group border-border bg-surface min-w-0 overflow-hidden rounded-3xl border shadow-sm"
            >
              {noticiaPrincipal.imagemCapaUrl ? (
                <img
                  src={noticiaPrincipal.imagemCapaUrl}
                  alt=""
                  className="h-56 w-full object-cover"
                />
              ) : (
                <div className="from-primary to-primary-dark h-56 w-full bg-gradient-to-br" />
              )}
              <div className="p-5">
                <p className="text-muted text-xs">
                  {formatPublicDate(noticiaPrincipal.dataPublicacao)}
                </p>
                <h3 className="font-display mt-1 break-words text-2xl font-semibold leading-tight group-hover:underline">
                  {noticiaPrincipal.titulo}
                </h3>
                <p className="text-muted mt-2 line-clamp-3 text-sm leading-6">
                  {noticiaPrincipal.excerpt}
                </p>
              </div>
            </Link>
            <div className="flex min-w-0 flex-col gap-4">
              {outrasNoticias.slice(0, 4).map((noticia) => (
                <Link
                  key={noticia.slug}
                  href={noticia.href}
                  className="group border-border bg-surface flex min-w-0 items-center gap-3 rounded-3xl border p-4 shadow-sm"
                >
                  {noticia.imagemCapaUrl && (
                    <img
                      src={noticia.imagemCapaUrl}
                      alt=""
                      className="h-16 w-20 shrink-0 rounded-2xl object-cover"
                    />
                  )}
                  <span className="min-w-0">
                    <span className="text-muted block text-xs">
                      {formatPublicDate(noticia.dataPublicacao)}
                    </span>
                    <span className="font-display block break-words text-lg font-semibold leading-snug group-hover:underline">
                      {noticia.titulo}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-muted mt-4 text-sm leading-6">
            As notícias publicadas no Portal aparecem aqui. Enquanto isso, o arquivo completo
            continua no{' '}
            <a href="https://www.vl6.com.br/blog/categories/notícias" className="font-bold underline">
              site atual
            </a>
            .
          </p>
        )}
      </section>

      {data.agenda.length > 0 && (
        <section className="mt-8">
          <p className="vl6-eyebrow">Agenda pública</p>
          <h2 className="font-display text-3xl font-semibold">Próximos eventos abertos</h2>
          <div className="mt-4 grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.agenda.map((evento) => (
              <article
                key={`${evento.titulo}-${evento.dataInicio}`}
                className="border-border bg-surface min-w-0 overflow-hidden rounded-3xl border shadow-sm"
              >
                {evento.capaUrl && (
                  <img src={evento.capaUrl} alt="" className="h-36 w-full object-cover" />
                )}
                <div className="p-5">
                  <p className="text-accent text-xs font-extrabold uppercase tracking-wide">
                    {formatPublicDate(evento.dataInicio)}
                  </p>
                  <h3 className="font-display mt-1 break-words text-xl font-semibold leading-snug">
                    {evento.titulo}
                  </h3>
                  <p className="text-muted mt-1 break-words text-sm">{evento.local}</p>
                  {evento.descricaoCurta && (
                    <p className="text-muted mt-2 text-sm leading-6">{evento.descricaoCurta}</p>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {data.galeria.length > 0 && (
        <section className="mt-8">
          <p className="vl6-eyebrow">Galeria</p>
          <h2 className="font-display text-3xl font-semibold">Memória em imagens</h2>
          <div className="mt-4 grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {data.galeria.map((foto) => (
              <figure key={foto.id} className="min-w-0 overflow-hidden rounded-3xl">
                <img src={foto.src} alt={foto.altText} className="h-40 w-full object-cover" />
                {foto.caption && (
                  <figcaption className="text-muted break-words px-1 py-2 text-xs">
                    {foto.caption}
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
        </section>
      )}
    </PublicShell>
  );
}

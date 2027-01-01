import { ContextReturn } from '@/components/layout/context-link';
import Link from '@/components/layout/context-link';
import { notFound, redirect } from 'next/navigation';
import { createServerContainer } from '@vl6/infra';
import { Badge } from '@vl6/ui';
import { getCurrentTenant } from '@/lib/tenant/get-current-tenant';
import { getCurrentSession } from '@/lib/auth/get-current-session';
import { NewsCommentForm } from '@/modules/content/components/news-comment-form';
import { NewsImageGallery } from '@/modules/content/components/news-image-gallery';
import { NewsInstagramLinks } from '@/modules/content/components/news-instagram-links';
import { resolveCommentAuthorNames } from '@/modules/content/lib/resolve-comment-authors';
import { isPalavraDoVeneravel } from '@/modules/content/lib/palavra-do-veneravel';
import { semRodapeDeImportacao } from '@/lib/content/rodape-importacao';
import { listarNoticiasPublicadas } from '@/lib/content/noticias-publicadas';

function formatDate(date: Date | null): string {
  return date
    ? new Intl.DateTimeFormat('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }).format(new Date(date))
    : '';
}

function readingTime(html: string): number {
  const words = html
    .replace(/<[^>]*>/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
}

function splitNewsGallery(html: string): { bodyHtml: string; images: string[] } {
  const galleryMatch = html.match(/<div data-news-gallery="true">([\s\S]*?)<\/div>/i);
  if (!galleryMatch) return { bodyHtml: html, images: [] };

  const images: string[] = [];
  const galleryHtml = galleryMatch[1] ?? '';
  for (const match of galleryHtml.matchAll(/<img\b[^>]*\bsrc\s*=\s*(["'])(.*?)\1/gi)) {
    const src = match[2]?.replace(/&amp;/g, '&');
    // Pedaços de srcset do Wix gravados por importações antigas viravam
    // links de página (`vl6.com.br/post/enc_auto/...`), não fotos.
    if (src && !/^https?:\/\/(www\.)?vl6\.com\.br\/post\//i.test(src)) images.push(src);
  }

  return {
    bodyHtml: html.replace(galleryMatch[0], '').trim(),
    images: [...new Set(images)],
  };
}

export default async function PublicNewsDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const current = await getCurrentTenant();
  if (!current) notFound();
  const { slug } = await params;

  const container = createServerContainer();
  const news = await container.repositories.news.findPublishedBySlug(current.tenant.id, slug);
  if (!news) notFound();
  // Endereço antigo de uma Palavra cai na página própria dela, nunca na
  // leitura de notícia.
  if (isPalavraDoVeneravel(news)) redirect(`/palavra-do-veneravel/${news.slug}`);

  await container.repositories.news.incrementViews(news.id).catch(() => undefined);

  const [comments, session, relatedPage, linkedEvent] = await Promise.all([
    container.repositories.newsComment.listApprovedByNews(news.id),
    getCurrentSession(),
    listarNoticiasPublicadas(current.tenant.id, 12).then((items) => ({ items })),
    news.eventId
      ? container.repositories.event
          .findById(news.eventId)
          .then((event) =>
            event && event.tenantId === current.tenant.id && !event.deletedAt ? event : null,
          )
      : Promise.resolve(null),
  ]);
  const authorNames = await resolveCommentAuthorNames(container, current.tenant.id, comments);

  const related = relatedPage.items
    .filter((item) => item.id !== news.id && item.categoria === news.categoria)
    .slice(0, 3);
  const { bodyHtml, images: galleryImages } = splitNewsGallery(
    semRodapeDeImportacao(news.conteudoHtml),
  );

  return (
    <article className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <ContextReturn
        fallbackHref="/noticias"
        fallbackLabel="Voltar para Notícias"
        title={news.titulo}
      />

      <div className="mt-5 grid gap-8 xl:grid-cols-[minmax(0,1fr)_300px]">
        <main className="min-w-0">
          <header className="mx-auto max-w-4xl">
            <div className="flex flex-wrap gap-2">
              <Badge variant="accent">{news.categoria}</Badge>
              {news.destaquePrincipal && <Badge variant="outline">Destaque principal</Badge>}
              {!news.destaquePrincipal && news.destaque && (
                <Badge variant="outline">Destaque</Badge>
              )}
            </div>

            <h1 className="vl6-titulo-tela mt-4 text-balance">{news.titulo}</h1>
            {news.subtitulo && (
              <p className="text-muted mt-4 text-lg leading-relaxed">{news.subtitulo}</p>
            )}

            <div className="text-muted mt-5 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              <span>Publicado em {formatDate(news.dataPublicacao)}</span>
              {linkedEvent && <span>Acontecimento em {formatDate(linkedEvent.dataInicio)}</span>}
              <span>{readingTime(news.conteudoHtml)} min de leitura</span>
              <span>{news.contagemVisualizacoes + 1} visualizações</span>
            </div>
          </header>

          {news.imagemCapaUrl && (
            <img
              src={news.imagemCapaUrl}
              alt={news.titulo}
              className="mx-auto mt-7 max-h-[560px] w-full max-w-5xl rounded-2xl object-cover"
            />
          )}

          <div
            className="prose prose-slate prose-headings:font-display prose-img:rounded-xl mx-auto mt-8 max-w-3xl"
            dangerouslySetInnerHTML={{ __html: bodyHtml }}
          />

          <NewsImageGallery images={galleryImages} title={news.titulo} />
          <NewsInstagramLinks urls={news.instagramUrls ?? []} />

          <section className="border-border bg-surface mx-auto mt-10 max-w-3xl rounded-2xl border p-5">
            <p className="text-accent text-xs font-semibold uppercase tracking-widest">
              Memória da Loja
            </p>
            {linkedEvent ? (
              <>
                <h2 className="font-display mt-2 text-xl font-bold leading-tight">
                  Esta notícia documenta um acontecimento do Acervo VL6
                </h2>
                <p className="text-muted mt-2 text-sm leading-6">
                  A matéria foi publicada em {formatDate(news.dataPublicacao)}, mas está
                  historicamente vinculada a “{linkedEvent.titulo}”, realizado em{' '}
                  {formatDate(linkedEvent.dataInicio)}.
                </p>
                <Link
                  href={`/acervo/eventos/${linkedEvent.id}`}
                  className="text-primary mt-4 inline-flex text-sm font-semibold hover:underline"
                >
                  Explorar o acontecimento no Acervo VL6 →
                </Link>
              </>
            ) : (
              <>
                <h2 className="font-display mt-2 text-xl font-bold leading-tight">
                  Memória editorial
                </h2>
                <p className="text-muted mt-2 text-sm leading-6">
                  Esta notícia ainda não está vinculada a um Evento específico. Ela permanece
                  preservada e pesquisável no Acervo VL6 pela sua data editorial, título, categoria
                  e conteúdo.
                </p>
                <Link
                  href={`/acervo/pesquisar?q=${encodeURIComponent(news.titulo)}`}
                  className="text-primary mt-4 inline-flex text-sm font-semibold hover:underline"
                >
                  Localizar esta memória no Acervo →
                </Link>
              </>
            )}
          </section>

          <div className="border-border mx-auto mt-10 max-w-3xl border-t pt-7">
            <h2 className="font-display text-2xl font-semibold">Comentários</h2>
            {comments.length === 0 ? (
              <p className="text-muted mt-3 text-sm">Nenhum comentário ainda.</p>
            ) : (
              <ul className="mt-4 flex flex-col gap-3">
                {comments.map((comment) => (
                  <li
                    key={comment.id}
                    className="border-border bg-surface rounded-lg border p-4 text-sm"
                  >
                    <p className="mb-1 flex items-baseline gap-2">
                      <span className="font-semibold">{authorNames[comment.autorId]}</span>
                      <time className="text-muted text-xs">{formatDate(comment.createdAt)}</time>
                    </p>
                    <p>{comment.texto}</p>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4">
              {session ? (
                <NewsCommentForm newsId={news.id} slug={slug} />
              ) : (
                <p className="text-muted text-sm">
                  Faça login como Irmão para comentar nesta notícia.
                </p>
              )}
            </div>
          </div>
        </main>

        <aside className="xl:pt-3">
          <div className="border-border bg-surface sticky top-6 rounded-xl border p-4">
            <h2 className="font-display text-xl font-bold leading-tight">Leia também</h2>
            {related.length === 0 ? (
              <p className="text-muted mt-3 text-sm">Não há outras matérias desta editoria.</p>
            ) : (
              <div className="mt-3 flex flex-col gap-4">
                {related.map((item) => (
                  <Link key={item.id} href={`/noticias/${item.slug}`} className="group">
                    {item.imagemCapaUrl && (
                      <img
                        src={item.imagemCapaUrl}
                        alt=""
                        className="h-28 w-full rounded-lg object-cover"
                      />
                    )}
                    <p className="text-muted mt-2 text-xs">{formatDate(item.dataPublicacao)}</p>
                    <p className="font-display mt-1 font-semibold leading-snug group-hover:underline">
                      {item.titulo}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </article>
  );
}

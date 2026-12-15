import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createServerContainer } from '@vl6/infra';
import { Badge, Card } from '@vl6/ui';
import Link from '@/components/layout/context-link';
import { requireSession } from '@/lib/auth/require-session';
import { getCurrentTenant } from '@/lib/tenant/get-current-tenant';
import { isPalavraDoVeneravel } from '@/modules/content/lib/palavra-do-veneravel';
import { resolvePalavraDoVeneravelAccess } from '@/modules/content/lib/palavra-do-veneravel-access';

export const metadata: Metadata = { title: 'Palavra do Venerável · Portal do Irmão VL6' };

function formatDate(date: Date | null): string {
  return date
    ? new Intl.DateTimeFormat('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }).format(new Date(date))
    : '';
}

/**
 * Leitura da Palavra em página própria, com a formatação de sempre e as
 * palavras anteriores ao lado, sem misturar com Notícias.
 */
export default async function PalavraDoVeneravelDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const [session, current] = await Promise.all([requireSession(), getCurrentTenant()]);
  if (!current) notFound();
  const { slug } = await params;

  const container = createServerContainer();
  const palavra = await container.repositories.news.findPublishedBySlug(
    current.tenant.id,
    slug,
  );
  if (!palavra || !isPalavraDoVeneravel(palavra)) notFound();

  const [page, access] = await Promise.all([
    container.useCases.listPublishedNews.execute(current.tenant.id, { limit: 500 }),
    resolvePalavraDoVeneravelAccess(session.authContext),
  ]);
  const anteriores = page.items
    .filter((item) => item.id !== palavra.id && isPalavraDoVeneravel(item))
    .slice(0, 8);

  return (
    <article className="mx-auto w-full max-w-5xl">
      <Link
        href="/palavra-do-veneravel"
        className="text-primary text-sm font-semibold hover:underline"
      >
        ← Palavra do Venerável
      </Link>

      <header className="mt-5">
        <Badge variant="accent">Palavra do Venerável</Badge>
        <h1 className="font-display mt-4 text-balance text-4xl font-semibold leading-tight sm:text-5xl">
          {palavra.titulo}
        </h1>
        {palavra.subtitulo && (
          <p className="text-muted mt-4 text-lg italic leading-relaxed">
            {palavra.subtitulo}
          </p>
        )}
        <p className="text-muted mt-4 text-sm">
          {access.veneravelNome ? `${access.veneravelNome} · Venerável Mestre` : 'Venerável Mestre'}
          {palavra.dataPublicacao ? ` · ${formatDate(palavra.dataPublicacao)}` : ''}
        </p>
      </header>

      {palavra.imagemCapaUrl && (
        <img
          src={palavra.imagemCapaUrl}
          alt=""
          className="mt-7 max-h-[520px] w-full rounded-3xl object-cover"
        />
      )}

      <div
        className="prose prose-slate prose-headings:font-display mx-auto mt-8 max-w-3xl"
        dangerouslySetInnerHTML={{ __html: palavra.conteudoHtml }}
      />

      {anteriores.length > 0 && (
        <Card className="mx-auto mt-10 max-w-3xl p-5 shadow-sm sm:p-6">
          <h2 className="font-display text-2xl font-semibold">Palavras anteriores</h2>
          <ul className="mt-4 flex flex-col">
            {anteriores.map((item) => (
              <li key={item.id} className="border-border border-b last:border-0">
                <Link
                  href={`/palavra-do-veneravel/${item.slug}`}
                  className="group flex items-center justify-between gap-4 py-3"
                >
                  <span className="font-semibold group-hover:underline">{item.titulo}</span>
                  <span className="text-muted shrink-0 text-sm">
                    {formatDate(item.dataPublicacao)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </article>
  );
}

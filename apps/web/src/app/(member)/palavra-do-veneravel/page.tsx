import type { Metadata } from 'next';
import { createServerContainer } from '@vl6/infra';
import { Card, EmptyState, PageHero } from '@vl6/ui';
import Link from '@/components/layout/context-link';
import { requireSession } from '@/lib/auth/require-session';
import { getCurrentTenant } from '@/lib/tenant/get-current-tenant';
import {
  isPalavraDoVeneravel,
} from '@/modules/content/lib/palavra-do-veneravel';
import { resolvePalavraDoVeneravelAccess } from '@/modules/content/lib/palavra-do-veneravel-access';
import { publishDuePalavras } from '@/modules/content/lib/publish-due-palavras';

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
 * Página própria da Palavra do Venerável, separada das Notícias: só
 * palavras aparecem aqui, a mais recente em destaque e as anteriores em
 * lista própria.
 */
export default async function PalavraDoVeneravelPage() {
  const [session, current] = await Promise.all([requireSession(), getCurrentTenant()]);
  if (!current) return null;

  const container = createServerContainer();
  await publishDuePalavras(container, current.tenant.id);
  const [page, access] = await Promise.all([
    container.useCases.listPublishedNews.execute(current.tenant.id, { limit: 500 }),
    resolvePalavraDoVeneravelAccess(session.authContext),
  ]);
  const palavras = page.items.filter(isPalavraDoVeneravel);
  const [latest, ...anteriores] = palavras;

  return (
    <div className="flex w-full min-w-0 max-w-full flex-col gap-6 [&>*]:min-w-0">
      <PageHero
        kicker="Verdadeira Luz nº 6"
        title="Palavra do Venerável"
        description={
          access.veneravelNome
            ? `${access.veneravelNome} · Venerável Mestre${access.gestaoNome ? ` · Gestão ${access.gestaoNome}` : ''}`
            : 'A palavra semanal do Venerável Mestre, em página própria.'
        }
        actions={
          <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap [&>*]:w-full sm:[&>*]:w-auto">
            {access.podePublicar && (
              <Link
                href="/palavra-do-veneravel/publicar"
                className="bg-accent text-primary-dark inline-flex min-h-11 items-center rounded-full px-5 text-sm font-bold shadow-sm"
              >
                Publicar a palavra
              </Link>
            )}
            <Link
              href="#anteriores"
              className="border-border bg-surface text-foreground inline-flex min-h-11 max-w-full items-center justify-center whitespace-normal break-words rounded-full border px-5 text-center text-sm font-bold"
            >
              Palavras anteriores
            </Link>
            <a
              href="https://www.vl6.com.br/blog/categories/palavra-do-veneravel"
              target="_blank"
              rel="noreferrer"
              className="border-border bg-surface text-foreground inline-flex min-h-11 max-w-full items-center justify-center whitespace-normal break-words rounded-full border px-5 text-center text-sm font-bold"
            >
              No site público
            </a>
          </div>
        }
      />

      {!latest ? (
        <Card className="shadow-none">
          <EmptyState
            title="Nenhuma palavra publicada ainda"
            description="Assim que o Venerável Mestre publicar a primeira palavra pelo acesso próprio, ela aparece aqui e na tela principal."
          />
        </Card>
      ) : (
        <>
          <Card className="border-l-accent border-l-4 p-5 shadow-sm sm:p-6">
            <p className="vl6-eyebrow">Palavra mais recente</p>
            <Link href={`/palavra-do-veneravel/${latest.slug}`} className="group">
              {latest.imagemCapaUrl && (
                <img
                  src={latest.imagemCapaUrl}
                  alt=""
                  className="mt-4 h-52 w-full rounded-3xl object-cover"
                />
              )}
              <h2 className="font-display mt-4 text-3xl font-semibold leading-tight group-hover:underline">
                {latest.titulo}
              </h2>
              {latest.subtitulo && (
                <p className="text-muted mt-2 text-base italic">{latest.subtitulo}</p>
              )}
              <p className="text-muted mt-2 text-sm">{formatDate(latest.dataPublicacao)}</p>
            </Link>
            <Link
              href={`/palavra-do-veneravel/${latest.slug}`}
              className="bg-primary mt-5 inline-flex min-h-11 items-center rounded-full px-5 text-sm font-bold text-white shadow-sm"
            >
              Ler a palavra
            </Link>
          </Card>

          <Card id="anteriores" className="scroll-mt-24 p-5 shadow-sm sm:p-6">
              <h2 className="font-display text-2xl font-semibold">Palavras anteriores</h2>
              {anteriores.length === 0 ? (
                <p className="text-muted mt-3 text-sm leading-6">
                  Ainda não há palavras anteriores aqui. As já publicadas no site
                  público ficam em{' '}
                  <a
                    href="https://www.vl6.com.br/blog/categories/palavra-do-veneravel"
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold underline"
                  >
                    Palavra do Venerável no vl6.com.br
                  </a>
                  .
                </p>
              ) : (
              <ul className="mt-4 flex flex-col">
                {anteriores.map((palavra) => (
                  <li key={palavra.id} className="border-border border-b last:border-0">
                    <Link
                      href={`/palavra-do-veneravel/${palavra.slug}`}
                      className="group flex min-w-0 items-center justify-between gap-3 py-3"
                    >
                      <span className="min-w-0 break-words font-semibold [overflow-wrap:anywhere] group-hover:underline">
                        {palavra.titulo}
                      </span>
                      <span className="text-muted shrink-0 text-sm">
                        {formatDate(palavra.dataPublicacao)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              )}
              <div className="mt-4">
                <a
                  href="https://www.vl6.com.br/blog/categories/palavra-do-veneravel"
                  target="_blank"
                  rel="noreferrer"
                  className="border-border bg-surface text-foreground inline-flex min-h-11 max-w-full items-center justify-center whitespace-normal break-words rounded-full border px-5 text-center text-sm font-bold"
                >
                  Mais palavras no site público
                </a>
              </div>
          </Card>
        </>
      )}
    </div>
  );
}

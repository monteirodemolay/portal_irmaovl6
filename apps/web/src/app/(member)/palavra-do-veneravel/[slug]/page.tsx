import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createServerContainer } from '@vl6/infra';
import { Badge, Card } from '@vl6/ui';
import Link from '@/components/layout/context-link';
import { requireSession } from '@/lib/auth/require-session';
import { getCurrentTenant } from '@/lib/tenant/get-current-tenant';
import { isPalavraDoVeneravel } from '@/modules/content/lib/palavra-do-veneravel';
import { resolvePalavraDoVeneravelAccess } from '@/modules/content/lib/palavra-do-veneravel-access';
import { DeleteButton } from '@/components/admin/delete-button';
import { deletePalavraDoVeneravelAction } from '@/modules/content/actions/palavra-do-veneravel-actions';
import { palavraPresentation } from '@/modules/public-home/lib/public-home';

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

function escapar(texto: string): string {
  return texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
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
  const palavra = await container.repositories.news.findPublishedBySlug(current.tenant.id, slug);
  if (!palavra || !isPalavraDoVeneravel(palavra)) notFound();

  const [page, access] = await Promise.all([
    container.useCases.listPublishedNews.execute(current.tenant.id, { limit: 500 }),
    resolvePalavraDoVeneravelAccess(session.authContext),
  ]);
  // Mesma apresentação única do Site (Luís, 16/12 e 19/12/2026): tema e
  // subtítulo do texto uma vez no topo, sem resumo repetido, sem galeria
  // ou imagem repetindo a capa, sem "Fonte original" do Wix e com a
  // assinatura uma só vez, ao final, vinda da Gestão.
  const apresentacao = palavraPresentation(palavra.conteudoHtml);
  const capa = palavra.imagemCapaUrl;
  const corpoHtml = capa
    ? apresentacao.corpoHtml.replace(/<img\b[^>]*>/gi, (tag) => (tag.includes(capa) ? '' : tag))
    : apresentacao.corpoHtml;
  // Quem assinou o texto vale mais que a Gestão de hoje: Palavras antigas
  // continuam com o Venerável da época.
  const guardada = apresentacao.assinaturaGuardada;
  const assinaturaNome = guardada?.veneravelNome ?? access.veneravelNome ?? null;
  const gestaoNome = guardada ? guardada.gestaoNome : access.gestaoNome;
  const anteriores = page.items
    .filter((item) => item.id !== palavra.id && isPalavraDoVeneravel(item))
    .slice(0, 8);

  return (
    <article className="mx-auto w-full min-w-0 max-w-5xl [&>*]:min-w-0">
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
        {palavra.dataPublicacao && (
          <p className="text-muted mt-4 text-sm">{formatDate(palavra.dataPublicacao)}</p>
        )}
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
        dangerouslySetInnerHTML={{
          __html: `${apresentacao.tema ? `<h2>${escapar(apresentacao.tema)}</h2>` : ''}${
            apresentacao.subtitulo ? `<p><em>${escapar(apresentacao.subtitulo)}</em></p>` : ''
          }${corpoHtml}`,
        }}
      />

      <footer className="mx-auto mt-10 max-w-3xl border-t border-[#e7dfca] pt-6">
        <p className="font-display m-0 text-2xl font-semibold text-[#13234f]">
          {assinaturaNome ?? 'Venerável Mestre'}
        </p>
        <p className="m-0 mt-1 text-[#5d4c22]">
          Venerável Mestre
          {gestaoNome
            ? ` · ${/^gest[aã]o\b/i.test(gestaoNome) ? gestaoNome : `Gestão ${gestaoNome}`}`
            : ''}
        </p>
      </footer>

      {access.podePublicar && (
        <Card className="mx-auto mt-10 w-full min-w-0 max-w-3xl border-red-200 p-4 shadow-sm sm:p-6">
          <h2 className="font-display text-xl font-semibold">Palavra errada?</h2>
          <p className="text-muted mt-1 break-words text-sm leading-6">
            Excluir apaga esta Palavra do Portal do Irmão e do site público (vl6.com.br), nos dois
            lugares. A tela pede confirmação antes.
          </p>
          <DeleteButton
            action={deletePalavraDoVeneravelAction.bind(null, palavra.id)}
            confirmMessage={`Excluir "${palavra.titulo}" do Portal do Irmão e do site público (vl6.com.br)?`}
            label="Excluir esta Palavra dos dois lugares"
            variant="destructive"
            redirectTo="/palavra-do-veneravel"
            className="mt-4 min-h-12 w-full whitespace-normal break-words px-4 text-base sm:w-auto"
          />
        </Card>
      )}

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
                  <span className="min-w-0 break-words font-semibold [overflow-wrap:anywhere] group-hover:underline">
                    {item.titulo}
                  </span>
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

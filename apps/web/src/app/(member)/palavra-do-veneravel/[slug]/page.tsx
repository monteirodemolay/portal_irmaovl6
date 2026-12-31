import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createServerContainer } from '@vl6/infra';
import { Card } from '@vl6/ui';
import Link from '@/components/layout/context-link';
import { requireSession } from '@/lib/auth/require-session';
import { getCurrentTenant } from '@/lib/tenant/get-current-tenant';
import { isPalavraDoVeneravel } from '@/modules/content/lib/palavra-do-veneravel';
import { resolvePalavraDoVeneravelAccess } from '@/modules/content/lib/palavra-do-veneravel-access';
import { DeleteButton } from '@/components/admin/delete-button';
import { deletePalavraDoVeneravelAction } from '@/modules/content/actions/palavra-do-veneravel-actions';
import { palavraPresentation } from '@/modules/public-home/lib/public-home';
import { assinaturaDaPalavra } from '@/modules/public-home/lib/load-public-home';
import { PalavraLeitura } from '@/modules/public-home/components/palavra-leitura';
import { listarNoticiasPublicadas } from '@/lib/content/noticias-publicadas';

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
  const palavra = await container.repositories.news.findPublishedBySlug(current.tenant.id, slug);
  if (!palavra || !isPalavraDoVeneravel(palavra)) notFound();

  const [page, access] = await Promise.all([
    listarNoticiasPublicadas(current.tenant.id).then((items) => ({ items })),
    resolvePalavraDoVeneravelAccess(session.authContext),
  ]);
  // Tela única da Palavra (Luís, 19/12/2026): a mesma do pop-up, para
  // todas as Palavras. Assinatura e foto do Venerável da época; sem
  // cadastro da época, vale a assinatura guardada no texto e a Gestão
  // vigente.
  const epoca = await assinaturaDaPalavra(palavra.dataPublicacao);
  const guardada = palavra.conteudoHtml
    ? palavraPresentation(palavra.conteudoHtml).assinaturaGuardada
    : null;
  const assinaturaNome = epoca?.veneravelNome ?? guardada?.veneravelNome ?? access.veneravelNome;
  const gestaoNome = epoca ? epoca.gestaoNome : guardada ? guardada.gestaoNome : access.gestaoNome;
  const anteriores = page.items
    .filter((item) => item.id !== palavra.id && isPalavraDoVeneravel(item))
    .slice(0, 8);

  return (
    <article className="mx-auto w-full min-w-0 max-w-[768px] [&>*]:min-w-0">
      <Link
        href="/palavra-do-veneravel"
        className="text-primary text-sm font-semibold hover:underline"
      >
        ← Palavra do Venerável
      </Link>

      <div className="mx-auto mt-5 max-w-[760px] overflow-hidden rounded-[28px] border border-[#e7dfca] bg-gradient-to-b from-[#fffaf0] to-[#f6efe0] text-[#10233f] shadow-sm">
        <PalavraLeitura
          variante="portal"
          titulo={palavra.titulo}
          conteudoHtml={palavra.conteudoHtml}
          veneravelNome={assinaturaNome}
          gestaoNome={gestaoNome}
          fotoUrl={epoca?.fotoUrl ?? palavra.imagemCapaUrl ?? null}
          dataLabel={
            palavra.dataPublicacao
              ? new Intl.DateTimeFormat('pt-BR').format(new Date(palavra.dataPublicacao))
              : ''
          }
        />
      </div>

      {access.podePublicar && (
        <Card className="mx-auto mt-10 w-full min-w-0 max-w-3xl border-red-200 p-4 shadow-sm sm:p-6">
          <h2 className="font-display text-xl font-bold leading-tight">Palavra errada?</h2>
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

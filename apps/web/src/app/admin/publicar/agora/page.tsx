import Link from 'next/link';
import { notFound } from 'next/navigation';
import { hasPermission } from '@vl6/domain';
import { PageHero } from '@vl6/ui';
import { isAdminPathAllowed } from '@/lib/auth/is-admin-tier';
import { requireSession } from '@/lib/auth/require-session';
import { visiblePublishTypes } from '@/modules/admin/lib/publish-types';

export const metadata = { title: 'Publicar agora · Gestão VL6' };

/**
 * Assistente único "Publicar agora".
 *
 * Caminho curto e guiado a partir do Acontecimento, sem duplicar cadastro e
 * sem remover nenhuma tela atual: o assistente só organiza a decisão
 * (escolher o tipo → preencher uma vez na tela que já grava na origem →
 * revisar onde aparece → publicar e conferir em Publicações/Ficha Única).
 * Todas as telas existentes continuam acessíveis pelo menu e por
 * "Nova publicação".
 */
export default async function PublishNowPage({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string }>;
}) {
  const session = await requireSession();
  const types = visiblePublishTypes((permission) =>
    hasPermission(session.authContext, permission),
  ).filter((type) => isAdminPathAllowed(session.role, type.href));
  if (types.length === 0) notFound();
  const { tipo } = await searchParams;
  const selected = types.find((type) => type.key === tipo) ?? types[0];
  if (!selected) notFound();

  return (
    <div className="flex min-w-0 flex-col gap-8">
      <PageHero
        kicker="Publicar agora"
        title="Publicar sem se perder"
        description="Escolha o que aconteceu ou o que você quer comunicar. Você preenche uma vez, na tela certa, e confere onde os Irmãos vão ver antes de valer."
      />

      <ol className="border-border bg-surface grid grid-cols-1 gap-3 rounded-2xl border p-4 text-sm shadow-sm sm:grid-cols-4 sm:p-5">
        {[
          ['Passo 1', 'Escolha o tipo', 'Sessão, aviso, notícia, fotos ou documento.'],
          [
            'Passo 2',
            'Preencha uma vez',
            'O acontecimento é o centro; nada é cadastrado duas vezes.',
          ],
          [
            'Passo 3',
            'Revise onde aparece',
            'Confira abaixo onde os Irmãos vão ver e o que faz valer.',
          ],
          [
            'Passo 4',
            'Publique e confira',
            'Acompanhe, edite ou encerre em Publicações e na Ficha Única.',
          ],
        ].map(([step, title, detail]) => (
          <li key={step} className="min-w-0 break-words">
            <span className="vl6-eyebrow">{step}</span>
            <p className="mt-1 font-semibold">{title}</p>
            <p className="text-muted mt-0.5">{detail}</p>
          </li>
        ))}
      </ol>

      <section aria-labelledby="publicar-agora-tipo" className="space-y-3">
        <h2 id="publicar-agora-tipo" className="font-display text-xl font-semibold leading-snug">
          1. O que você quer publicar?
        </h2>
        <ul className="flex flex-wrap gap-2">
          {types.map((type) => (
            <li key={type.key}>
              <Link
                href={`/admin/publicar/agora?tipo=${type.key}`}
                aria-current={type.key === selected.key ? 'page' : undefined}
                className={
                  type.key === selected.key
                    ? 'bg-accent text-primary-dark focus-visible:ring-accent inline-flex min-h-11 items-center rounded-full px-4 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2'
                    : 'border-border bg-surface hover:border-accent/60 focus-visible:ring-accent inline-flex min-h-11 items-center rounded-full border px-4 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2'
                }
              >
                {type.title}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section
        aria-labelledby="publicar-agora-revisao"
        className="border-border bg-surface space-y-4 rounded-2xl border p-5 shadow-sm sm:p-6"
      >
        <div>
          <span className="vl6-eyebrow">2 e 3. Preencher e revisar</span>
          <h2
            id="publicar-agora-revisao"
            className="font-display mt-1 text-2xl font-semibold leading-snug"
          >
            {selected.title}
          </h2>
          <p className="mt-2 text-sm leading-6">{selected.what}</p>
        </div>
        <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 [&>*]:min-w-0">
          <div className="border-border rounded-xl border p-4">
            <dt className="vl6-eyebrow">Onde os Irmãos vão ver</dt>
            <dd className="mt-1 leading-6">{selected.appearsIn}</dd>
          </div>
          <div className="border-border rounded-xl border p-4">
            <dt className="vl6-eyebrow">O que faz valer</dt>
            <dd className="mt-1 leading-6">{selected.howPublishes}</dd>
          </div>
        </dl>
        <p className="text-muted text-sm leading-6">
          Ao continuar, você abre a tela que já grava na origem — sem cadastro duplicado. Se for
          notícia ou fotos de um fato, tudo fica ligado ao mesmo acontecimento, na Ficha Única.
        </p>
        <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap [&>*]:min-w-0 [&>*]:max-w-full [&>*]:whitespace-normal [&>*]:break-words">
          <Link
            href={selected.href}
            className="bg-accent text-primary-dark focus-visible:ring-accent inline-flex min-h-12 items-center rounded-xl px-5 py-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2"
          >
            {selected.cta}
          </Link>
          <Link
            href="/admin/publicar"
            className="border-border hover:border-primary/40 focus-visible:ring-accent inline-flex min-h-12 items-center rounded-xl border px-5 py-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2"
          >
            Ver todas as opções em Nova publicação
          </Link>
        </div>
      </section>

      <section
        aria-labelledby="publicar-agora-conferir"
        className="border-border bg-surface space-y-3 rounded-2xl border p-5 shadow-sm sm:p-6"
      >
        <span className="vl6-eyebrow">4. Publicar e conferir</span>
        <h2
          id="publicar-agora-conferir"
          className="font-display text-xl font-semibold leading-snug"
        >
          Depois de salvar, confira aqui
        </h2>
        <p className="text-muted text-sm leading-6">
          Em Publicações você vê tudo o que já existe numa lista só, abre a Ficha Única do
          acontecimento e completa notícia, aviso, fotos, documentos e Acervo sem começar do zero.
          Pendências aparecem em linguagem simples na página Hoje da Gestão VL6.
        </p>
        <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap [&>*]:min-w-0 [&>*]:max-w-full [&>*]:whitespace-normal [&>*]:break-words">
          <Link
            href="/admin/publicacoes"
            className="border-border hover:border-primary/40 focus-visible:ring-accent inline-flex min-h-11 items-center rounded-xl border px-4 py-2.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2"
          >
            Abrir Publicações
          </Link>
          <Link
            href="/admin/novo"
            className="border-border hover:border-primary/40 focus-visible:ring-accent inline-flex min-h-11 items-center rounded-xl border px-4 py-2.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2"
          >
            Voltar à Gestão VL6
          </Link>
        </div>
      </section>
    </div>
  );
}

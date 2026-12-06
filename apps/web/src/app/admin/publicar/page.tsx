import Link from 'next/link';
import { notFound } from 'next/navigation';
import { hasPermission } from '@vl6/domain';
import { PageHero } from '@vl6/ui';
import { isAdminPathAllowed } from '@/lib/auth/is-admin-tier';
import { requireSession } from '@/lib/auth/require-session';
import { visiblePublishTypes, type PublishType } from '@/modules/admin/lib/publish-types';

export const metadata = { title: 'Nova publicação · Administração VL6' };

function TypeCard({ type, primary }: { type: PublishType; primary: boolean }) {
  return (
    <li className="border-border bg-surface flex flex-col gap-3 rounded-2xl border p-5 shadow-sm">
      <h3 className="font-display text-lg font-semibold">{type.title}</h3>
      <p className="text-sm leading-6">{type.what}</p>
      <dl className="text-muted space-y-1.5 text-xs leading-5">
        <div>
          <dt className="inline font-semibold">Aparece em: </dt>
          <dd className="inline">{type.appearsIn}</dd>
        </div>
        <div>
          <dt className="inline font-semibold">Como publicar: </dt>
          <dd className="inline">{type.howPublishes}</dd>
        </div>
      </dl>
      <Link
        href={type.href}
        className={
          primary
            ? 'bg-accent text-primary-dark focus-visible:ring-accent mt-auto rounded-xl px-4 py-3 text-center text-sm font-semibold focus-visible:outline-none focus-visible:ring-2'
            : 'border-border hover:border-primary/40 focus-visible:ring-accent mt-auto rounded-xl border px-4 py-3 text-center text-sm font-semibold focus-visible:outline-none focus-visible:ring-2'
        }
      >
        {type.cta}
      </Link>
    </li>
  );
}

/**
 * Porta única de criação. Não grava nada: cada botão abre a tela que já grava
 * na origem, para que nada seja cadastrado em duplicidade. Cada destino mantém
 * a própria verificação de permissão no servidor.
 */
export default async function NewPublicationPage() {
  const session = await requireSession();
  const types = visiblePublishTypes((permission) =>
    hasPermission(session.authContext, permission),
  ).filter((type) => isAdminPathAllowed(session.role, type.href));
  if (types.length === 0) notFound();
  const primary = types.filter((type) => type.primary);
  const others = types.filter((type) => !type.primary);

  return (
    <div className="flex min-w-0 flex-col gap-8">
      <PageHero
        kicker="Publicar"
        title="Nova publicação"
        description="Escolha o que você quer publicar. Cada cartão mostra onde os Irmãos vão ver e o que falta para valer."
      />
      <section aria-labelledby="tipos-principais" className="space-y-3">
        <h2 id="tipos-principais" className="sr-only">
          Tipos de publicação
        </h2>
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {primary.map((type) => (
            <TypeCard key={type.key} type={type} primary />
          ))}
        </ul>
      </section>
      {others.length > 0 && (
        <section aria-labelledby="outros-conteudos" className="space-y-3">
          <h2 id="outros-conteudos" className="font-display text-lg font-semibold">
            Outros conteúdos
          </h2>
          <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {others.map((type) => (
              <TypeCard key={type.key} type={type} primary={false} />
            ))}
          </ul>
        </section>
      )}
      <p className="text-muted text-xs">
        Para ver, editar ou publicar o que já existe, use{' '}
        <Link href="/admin/publicacoes" className="text-primary font-semibold underline">
          Publicações
        </Link>
        .
      </p>
    </div>
  );
}

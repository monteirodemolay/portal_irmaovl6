import Link from '@/components/link';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { gestaoUi as ui } from '@/components/gestao-ui';
import type { CurrentSession } from '@/lib/auth/get-current-session';
import { isAdminPathAllowed } from '@/lib/auth/is-admin-tier';
import { visiblePublishTypes } from '@/modules/admin/lib/publish-types';
import { podePublicarPalavraDoVeneravel } from '@/modules/content/lib/palavra-do-veneravel-access';
import { carregarParaContinuar } from '../lib/carregar-porta';
import { ContinuarAcontecimento } from './continuar-acontecimento';

/**
 * Porta única (aprovada por Luís em 31/12/2026): registrar, continuar um
 * acontecimento ou publicar outra coisa. Sessão e evento têm uma ficha só;
 * texto, fotos e divulgação ficam nela.
 */
export async function PortaPublicar({ session }: { session: CurrentSession }) {
  const ctx = session.authContext;
  const pode = (p: Parameters<typeof hasPermission>[1]) => hasPermission(ctx, p);
  const [palavra, continuar] = await Promise.all([
    podePublicarPalavraDoVeneravel(ctx),
    pode('event:read') ? carregarParaContinuar(createServerContainer(), ctx) : null,
  ]);
  const outras = visiblePublishTypes(pode).filter((tipo) =>
    tipo.key === 'palavra-do-veneravel'
      ? palavra
      : !tipo.acontecimento && isAdminPathAllowed(session.role, tipo.href),
  );

  return (
    <>
      <header className="min-w-0">
        <h1 className="vl6-titulo-tela">O que vamos publicar?</h1>
        <p className={`${ui.texto} mt-2`}>
          Sessões e eventos têm uma ficha só. Texto, fotos e divulgação ficam nela.
        </p>
        {pode('event:create') && pode('event:read') ? (
          <Link
            href="/admin/novo/publicar/registrar"
            className={`${ui.primario} mt-5 w-full gap-2 sm:w-fit`}
          >
            <span aria-hidden="true">+</span> Registrar sessão ou evento
          </Link>
        ) : null}
      </header>
      <div className="grid min-w-0 items-start gap-5 lg:!grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {continuar ? <ContinuarAcontecimento iniciais={continuar} /> : null}
        {outras.length > 0 ? (
          <div className={ui.cartao}>
            <h2 className={ui.subtitulo}>Publicar outra coisa</h2>
            <ul className="m-0 mt-3 list-none p-0">
              {outras.map((tipo) => (
                <li key={tipo.key} className="border-t border-[#efe8d6]">
                  <Link
                    href={tipo.href}
                    className="flex min-h-14 items-center gap-3 py-3 hover:bg-[#fbf7ec]"
                  >
                    <span className="min-w-0 flex-1">
                      <span className={ui.linkTitulo}>{tipo.title}</span>
                      <span className="block text-sm text-[#43536b]">{tipo.what}</span>
                    </span>
                    <span aria-hidden="true" className="text-xl text-[#7d6210]">
                      ›
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
      {pode('event:read') ? (
        <Link href="/admin/publicacoes" className={`${ui.secundario} w-full sm:w-fit`}>
          Ver tudo o que já foi publicado
        </Link>
      ) : null}
    </>
  );
}

import Link from 'next/link';
import type { ReactNode } from 'react';

const NAV = [
  { href: '/inicio', label: 'Início' },
  { href: '/inicio/noticias', label: 'Notícias' },
  { href: '/inicio/palavra-do-veneravel', label: 'Palavra do Venerável' },
  { href: '/inicio/gestoes', label: 'Gestões' },
  { href: '/inicio/a-maconaria', label: 'A Maçonaria' },
] as const;

/**
 * Casca da página pública servida pelo Portal: mesma identidade
 * azul-marinho/dourado/serifada, brasão oficial intacto, fácil no celular.
 * O Wix (vl6.com.br) continua no ar como reserva até o corte aprovado.
 */
export function PublicShell({
  tenantNome,
  brasaoUrl,
  gestaoNome,
  children,
}: {
  tenantNome: string;
  brasaoUrl: string | null;
  gestaoNome?: string | null;
  children: ReactNode;
}) {
  return (
    <div className="bg-background text-foreground min-h-screen w-full min-w-0 max-w-full overflow-x-clip">
      <header className="bg-primary-dark text-white">
        <div className="mx-auto flex w-full min-w-0 max-w-6xl flex-wrap items-center gap-3 px-4 py-4 sm:px-6">
          <Link href="/inicio" className="flex min-w-0 items-center gap-3">
            {brasaoUrl && (
              <img
                src={brasaoUrl}
                alt={`Brasão da ${tenantNome}`}
                className="ring-accent/70 h-12 w-12 shrink-0 rounded-full object-contain ring-2"
              />
            )}
            <span className="min-w-0">
              <span className="font-display block truncate text-lg font-semibold leading-tight">
                {tenantNome}
              </span>
              <span className="text-accent block text-[11px] font-bold uppercase tracking-[0.16em]">
                Portal VL6 · Rio Verde/GO{gestaoNome ? ` · Gestão ${gestaoNome}` : ''}
              </span>
            </span>
          </Link>
          <Link
            href="/login"
            className="bg-accent text-primary-dark ml-auto inline-flex min-h-11 items-center rounded-full px-5 text-sm font-extrabold shadow-sm"
          >
            Área do Irmão
          </Link>
        </div>
        <nav aria-label="Página pública" className="border-t border-white/10">
          <div className="mx-auto flex w-full min-w-0 max-w-6xl flex-wrap gap-1 px-4 py-2 sm:px-6">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-white/85 hover:bg-white/10 hover:text-white"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      </header>

      <main className="mx-auto w-full min-w-0 max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>

      <footer className="bg-primary-dark mt-10 text-white">
        <div className="mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-3 px-4 py-8 sm:px-6">
          <p className="font-display text-lg font-semibold">{tenantNome}</p>
          <p className="text-sm text-white/70">
            Jurisdicionada à Grande Loja Maçônica do Estado de Goiás · Rio Verde/GO
            {gestaoNome ? ` · Gestão ${gestaoNome}` : ''}
          </p>
          <p className="text-sm italic text-white/70">“Fortalecendo Laços, Construindo o Futuro”</p>
          <div className="flex flex-wrap gap-2 pt-2">
            <Link
              href="/inicio/noticias"
              className="inline-flex min-h-11 items-center rounded-full border border-white/25 px-4 text-sm font-semibold"
            >
              Mais notícias
            </Link>
            <Link
              href="/inicio/palavra-do-veneravel"
              className="inline-flex min-h-11 items-center rounded-full border border-white/25 px-4 text-sm font-semibold"
            >
              Palavras anteriores
            </Link>
            <a
              href="https://www.vl6.com.br/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center rounded-full border border-white/25 px-4 text-sm font-semibold"
            >
              Site atual (vl6.com.br)
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function formatPublicDate(iso: string | null): string {
  if (!iso) return '';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'America/Sao_Paulo',
  }).format(new Date(iso));
}

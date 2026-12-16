import Link from 'next/link';
import type { ReactNode } from 'react';
import { PublicMenu } from './public-menu';

/**
 * Casca da página pública servida pelo Portal, refeita a partir da tela
 * inicial atual do vl6.com.br: topo escuro com hambúrguer à esquerda, logo
 * Portal VL6 ao centro e brasões à direita; menu lateral igual ao site
 * atual; rodapé "Fique conectado" com os dados públicos da Loja.
 * Logos e brasões são os arquivos reais já existentes, sem redesenho.
 * O Wix continua no ar como reserva até Luís aprovar o corte de domínio.
 */
export function PublicShell({
  tenantNome,
  brasaoUrl,
  gestaoNome,
  variant = 'page',
  children,
}: {
  tenantNome: string;
  brasaoUrl: string | null;
  gestaoNome?: string | null;
  variant?: 'home' | 'page';
  children: ReactNode;
}) {
  const year = new Date().getFullYear();
  return (
    <div className="text-foreground min-h-screen w-full min-w-0 max-w-full overflow-x-clip bg-[#fbf8f1]">
      <header className="bg-primary-dark sticky top-0 z-40 text-white shadow-sm">
        <div className="mx-auto grid h-16 w-full min-w-0 max-w-6xl grid-cols-[3rem_minmax(0,1fr)_auto] items-center gap-2 px-3 sm:h-[4.5rem] sm:px-5">
          <PublicMenu />
          <Link
            href="/inicio"
            aria-label={`${tenantNome} — início`}
            className="flex min-w-0 justify-center"
          >
            <img
              src="/branding/logo-light.png"
              alt="Portal VL6"
              className="h-10 w-auto max-w-[11rem] object-contain sm:h-12 sm:max-w-[14rem]"
            />
          </Link>
          <div className="flex shrink-0 items-center gap-1.5" aria-hidden="true">
            <img
              src="/branding/gestao-2026-2027.png"
              alt=""
              className="h-10 w-10 rounded-full object-contain sm:h-12 sm:w-12"
            />
            <img
              src={brasaoUrl ?? '/branding/brasao.png'}
              alt=""
              className="h-10 w-10 rounded-full object-contain sm:h-12 sm:w-12"
            />
          </div>
        </div>
      </header>

      {variant === 'home' ? (
        <main className="w-full min-w-0 max-w-full">{children}</main>
      ) : (
        <main className="mx-auto w-full min-w-0 max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
          {children}
        </main>
      )}

      <footer id="contato" className="bg-[#3f3f3f] text-white">
        <div className="mx-auto flex w-full min-w-0 max-w-4xl flex-col items-center gap-4 px-5 py-9 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.32em]">Fique conectado</p>
          <div className="flex items-center gap-6">
            <a
              href="https://www.vl6.com.br/"
              target="_blank"
              rel="noreferrer"
              aria-label="YouTube da Verdadeira Luz nº 6 no site atual"
              className="flex h-11 w-11 items-center justify-center rounded-full transition hover:bg-white/10"
            >
              <svg viewBox="0 0 24 24" className="h-6 w-6 fill-current" aria-hidden="true">
                <path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12 31 31 0 0 0 1 16.8a3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 23.5 12 31 31 0 0 0 23 7.2ZM9.8 15.5v-7l6 3.5-6 3.5Z" />
              </svg>
            </a>
            <a
              href="https://www.facebook.com/lojavl6"
              target="_blank"
              rel="noreferrer"
              aria-label="Facebook da Verdadeira Luz nº 6"
              className="flex h-11 w-11 items-center justify-center rounded-full transition hover:bg-white/10"
            >
              <svg viewBox="0 0 24 24" className="h-6 w-6 fill-current" aria-hidden="true">
                <path d="M13.5 22v-8h2.7l.4-3.2h-3.1V8.7c0-.9.3-1.6 1.7-1.6h1.5V4.2c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.7H7.8V14h2.7v8h3Z" />
              </svg>
            </a>
            <a
              href="https://www.instagram.com/lojavl6/"
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram da Verdadeira Luz nº 6"
              className="flex h-11 w-11 items-center justify-center rounded-full transition hover:bg-white/10"
            >
              <svg
                viewBox="0 0 24 24"
                className="h-6 w-6 fill-none stroke-current"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.2" cy="6.8" r="1" className="fill-current stroke-none" />
              </svg>
            </a>
          </div>
          <p className="text-sm leading-relaxed text-white/85">
            © {year} por LOJA MAÇÔNICA
            <br />
            VERDADEIRA LUZ Nº 06
            {gestaoNome ? ` · Gestão ${gestaoNome}` : ''}
          </p>
          <address className="text-sm not-italic leading-relaxed text-white/75">
            Loja Simbólica Verdadeira Luz 06 - CNPJ: 02.454.130/0001-20 - Rua Raul Seabra, 71,
            Centro, Rio Verde, GO 75.901-300
            <br />
            <a href="mailto:arls006@gleg.org.br" className="underline-offset-4 hover:underline">
              arls006@gleg.org.br
            </a>
          </address>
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

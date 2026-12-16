import Link from 'next/link';
import type { ReactNode } from 'react';
import { CONTATO } from '../lib/institutional-content';
import { PublicMenu } from './public-menu';

/**
 * Casca da página pública servida pelo Portal, copiada do vl6.com.br
 * atual (prints de Luís, 15/12/2026): topo escuro com menu hambúrguer à
 * esquerda, logo Portal VL6 ao centro e brasões da Loja e da GLEG à
 * direita; rodapé cinza-escuro "Fique conectado" com redes, CNPJ,
 * endereço e e-mail. Logos e brasões são os arquivos originais do site,
 * sem redesenho. O Wix continua no ar como reserva até o corte aprovado.
 *
 * `tenantNome`, `brasaoUrl` e `gestaoNome` seguem aceitos para as páginas
 * que já usavam a casca; `bleed` deixa a página ocupar a largura toda
 * (início), sem a coluna central.
 */
export function PublicShell({
  children,
  bleed = false,
}: {
  tenantNome?: string;
  brasaoUrl?: string | null;
  gestaoNome?: string | null;
  bleed?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className="min-h-screen w-full min-w-0 max-w-full overflow-x-clip bg-white text-[#303132]"
      style={{ fontFamily: 'var(--font-publico-sans), Raleway, sans-serif' }}
    >
      <header className="sticky top-0 z-40 bg-[#303132] text-white shadow-md">
        <div className="mx-auto grid h-[76px] w-full max-w-6xl grid-cols-[auto_1fr_auto] items-center gap-2 px-3 sm:h-[88px] sm:px-6">
          <PublicMenu />
          <Link href="/inicio" aria-label="Portal VL6, início" className="flex justify-center">
            <img
              src="/inicio/logo-portal-vl6.webp"
              alt="Portal VL6"
              width={520}
              height={153}
              className="h-10 w-auto sm:h-12"
            />
          </Link>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <img
              src="/inicio/brasao-gleg.webp"
              alt="Brasão da Grande Loja Maçônica do Estado de Goiás"
              width={200}
              height={203}
              className="h-11 w-11 object-contain sm:h-14 sm:w-14"
            />
            <img
              src="/inicio/brasao-loja.webp"
              alt="Brasão da Loja Maçônica Verdadeira Luz nº 6"
              width={200}
              height={201}
              className="h-11 w-11 object-contain sm:h-14 sm:w-14"
            />
          </div>
        </div>
      </header>

      {bleed ? (
        <main>{children}</main>
      ) : (
        <main className="mx-auto w-full min-w-0 max-w-4xl px-5 py-10 sm:px-8 sm:py-14">
          {children}
        </main>
      )}

      <PublicFooter />
    </div>
  );
}

function PublicFooter() {
  return (
    <footer className="bg-[#303132] px-5 py-12 text-center text-[#dcdcdc]">
      <p className="text-lg uppercase tracking-[0.18em]">Fique conectado</p>
      <div className="mt-6 flex items-center justify-center gap-7">
        <a href={CONTATO.youtube} target="_blank" rel="noreferrer" aria-label="YouTube">
          <svg viewBox="0 0 24 24" className="h-7 w-7 fill-white" aria-hidden="true">
            <path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8ZM9.8 15.1V8.9l5.4 3.1-5.4 3.1Z" />
          </svg>
        </a>
        <a href={CONTATO.facebook} target="_blank" rel="noreferrer" aria-label="Facebook">
          <svg viewBox="0 0 24 24" className="h-7 w-7 fill-white" aria-hidden="true">
            <path d="M14 8V6.2c0-.8.2-1.2 1.4-1.2H17V2h-2.6C11.3 2 10 3.5 10 6v2H8v3h2v11h4V11h2.7l.4-3H14Z" />
          </svg>
        </a>
        <a href={CONTATO.instagram} target="_blank" rel="noreferrer" aria-label="Instagram">
          <svg viewBox="0 0 24 24" className="h-7 w-7 fill-none stroke-white" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="5" strokeWidth="2" />
            <circle cx="12" cy="12" r="4" strokeWidth="2" />
            <circle cx="17.5" cy="6.5" r="1" className="fill-white" stroke="none" />
          </svg>
        </a>
      </div>
      <p className="mt-6 text-base uppercase leading-snug">
        © {new Date().getFullYear()} por Loja Maçônica Verdadeira Luz Nº 06
      </p>
      <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed">
        Loja Simbolica Verdadeira Luz 06. - CNPJ: {CONTATO.cnpj} - {CONTATO.endereco}
        <br />
        <a href={`mailto:${CONTATO.email}`} className="hover:underline">
          {CONTATO.email}
        </a>
      </p>
    </footer>
  );
}

/** Título de seção no estilo do site: caixa alta, espaçado, sublinhado. */
export function PublicSectionTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-center text-[22px] font-semibold uppercase leading-snug tracking-[0.2em] underline decoration-1 underline-offset-[6px] sm:text-3xl">
      {children}
    </h2>
  );
}

/** Título de página interna (História, Contato…), no padrão do site. */
export function PublicPageTitle({ children }: { children: ReactNode }) {
  return (
    <h1 className="text-center text-3xl font-semibold uppercase tracking-[0.18em] sm:text-4xl">
      {children}
    </h1>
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

/** "há 11 horas", "há 3 dias": tempo relativo como no blog do Wix. */
export function formatPublicRelative(iso: string | null, now = new Date()): string {
  if (!iso) return '';
  const diffSeconds = Math.round((new Date(iso).getTime() - now.getTime()) / 1000);
  const rtf = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' });
  const abs = Math.abs(diffSeconds);
  if (abs < 3600) return rtf.format(Math.round(diffSeconds / 60) || -1, 'minute');
  if (abs < 86400) return rtf.format(Math.round(diffSeconds / 3600), 'hour');
  if (abs < 86400 * 30) return rtf.format(Math.round(diffSeconds / 86400), 'day');
  if (abs < 86400 * 365) return rtf.format(Math.round(diffSeconds / (86400 * 30)), 'month');
  return formatPublicDate(iso);
}

import type { Metadata } from 'next';
import { PublicShell } from '@/modules/public-home/components/public-shell';

export const metadata: Metadata = { title: 'Contato · Portal VL6' };

/** Contato público com os mesmos dados do rodapé do vl6.com.br atual. */
export default function PublicContatoPage() {
  return (
    <PublicShell
      tenantNome="Loja Maçônica Verdadeira Luz nº 6"
      brasaoUrl="/branding/brasao.png"
      gestaoNome="2026/2027"
    >
      <article className="mx-auto w-full min-w-0 max-w-3xl">
        <p className="vl6-eyebrow">Portal VL6</p>
        <h1 className="font-display mt-1 break-words text-4xl font-semibold leading-tight">
          Contato
        </h1>
        <address className="border-border bg-surface mt-6 rounded-3xl border p-6 not-italic leading-relaxed shadow-sm">
          <p className="font-display text-xl font-semibold">Loja Simbólica Verdadeira Luz 06</p>
          <p className="text-muted mt-2">
            CNPJ: 02.454.130/0001-20
            <br />
            Rua Raul Seabra, 71, Centro
            <br />
            Rio Verde, GO 75.901-300
          </p>
          <p className="mt-4">
            <a href="mailto:arls006@gleg.org.br" className="font-bold underline-offset-4 hover:underline">
              arls006@gleg.org.br
            </a>
          </p>
          <p className="mt-2 flex flex-wrap gap-x-5 gap-y-2 font-bold">
            <a
              href="https://www.instagram.com/lojavl6/"
              target="_blank"
              rel="noreferrer"
              className="underline-offset-4 hover:underline"
            >
              Instagram @lojavl6
            </a>
            <a
              href="https://www.facebook.com/lojavl6"
              target="_blank"
              rel="noreferrer"
              className="underline-offset-4 hover:underline"
            >
              Facebook
            </a>
          </p>
        </address>
      </article>
    </PublicShell>
  );
}

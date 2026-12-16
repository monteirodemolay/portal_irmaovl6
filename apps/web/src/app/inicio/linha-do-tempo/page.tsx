import type { Metadata } from 'next';
import Link from 'next/link';
import { LINHA_DO_TEMPO } from '@/modules/public-home/lib/institutional-content';
import { PublicPageTitle, PublicShell } from '@/modules/public-home/components/public-shell';

export const metadata: Metadata = { title: 'Linha do Tempo · Portal VL6' };

/** Marcos da História da Loja, em ordem, sem leitura do banco. */
export default function PublicLinhaDoTempoPage() {
  return (
    <PublicShell>
      <PublicPageTitle>Linha do Tempo</PublicPageTitle>
      <ol className="mx-auto mt-10 max-w-2xl border-l-2 border-[#c9a54a]">
        {LINHA_DO_TEMPO.map((marco) => (
          <li key={marco.data} className="relative pb-8 pl-6 last:pb-0">
            <span
              aria-hidden="true"
              className="absolute -left-[7px] top-1.5 h-3 w-3 rounded-full bg-[#c9a54a]"
            />
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-[#8a6d1f]">
              {marco.data}
            </p>
            <p className="mt-1 text-[17px] leading-relaxed">{marco.texto}</p>
          </li>
        ))}
      </ol>
      <p className="mt-10 text-center">
        <Link href="/inicio/historia" className="font-semibold underline underline-offset-4">
          Ler a História completa
        </Link>
      </p>
    </PublicShell>
  );
}

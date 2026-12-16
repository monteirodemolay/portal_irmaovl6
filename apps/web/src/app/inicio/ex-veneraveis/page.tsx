import type { Metadata } from 'next';
import Link from 'next/link';
import { EX_VENERAVEIS } from '@/modules/public-home/lib/institutional-content';
import { PublicPageTitle, PublicShell } from '@/modules/public-home/components/public-shell';

export const metadata: Metadata = { title: 'Ex-Veneráveis · Portal VL6' };

/**
 * Ex-Veneráveis na ordem do vl6.com.br/exveneraveis. Lista fixa no código
 * (sem leitura do banco); as diretorias completas ficam em Gestões.
 */
export default function PublicExVeneraveisPage() {
  return (
    <PublicShell>
      <PublicPageTitle>Ex-Veneráveis</PublicPageTitle>
      <ul className="mx-auto mt-10 grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2">
        {EX_VENERAVEIS.map((nome) => (
          <li
            key={nome}
            className="border border-[#e4e0d6] bg-[#faf8f3] px-4 py-3 text-center text-base font-semibold"
          >
            {nome}
          </li>
        ))}
      </ul>
      <p className="mt-10 text-center">
        <Link href="/inicio/gestoes" className="font-semibold underline underline-offset-4">
          Ver as Gestões e diretorias
        </Link>
      </p>
    </PublicShell>
  );
}

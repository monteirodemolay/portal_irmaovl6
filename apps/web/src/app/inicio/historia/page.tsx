import type { Metadata } from 'next';
import Link from 'next/link';
import { PublicShell } from '@/modules/public-home/components/public-shell';

export const metadata: Metadata = { title: 'História · Portal VL6' };

/**
 * História no menu público igual ao vl6.com.br atual. Página institucional
 * leve, sem leitura extra do banco: a memória detalhada continua nas
 * Gestões e ex-Veneráveis cadastrados no Portal e no site atual.
 */
export default function PublicHistoriaPage() {
  return (
    <PublicShell
      tenantNome="Loja Maçônica Verdadeira Luz nº 6"
      brasaoUrl="/branding/brasao.png"
      gestaoNome="2026/2027"
    >
      <article className="mx-auto w-full min-w-0 max-w-3xl">
        <p className="vl6-eyebrow">Portal VL6</p>
        <h1 className="font-display mt-1 break-words text-4xl font-semibold leading-tight">
          História
        </h1>
        <div className="prose prose-slate prose-headings:font-display mt-6 max-w-none break-words">
          <p>
            A Loja Maçônica Verdadeira Luz nº 6, de Rio Verde (GO), é jurisdicionada à Grande
            Loja Maçônica do Estado de Goiás e reúne Irmãos em torno de fraternidade,
            aperfeiçoamento pessoal, família e serviço à comunidade.
          </p>
          <p>
            A memória pública da Loja está nas suas Gestões, nos ex-Veneráveis Mestres, nas
            notícias e na Palavra do Venerável — tudo alimentado pelo cadastro do Portal, sem
            expor dados internos.
          </p>
        </div>
        <div className="mt-8 flex flex-wrap gap-2">
          <Link
            href="/inicio/gestoes"
            className="bg-primary inline-flex min-h-11 items-center rounded-full px-5 text-sm font-bold text-white"
          >
            Gestões e ex-Veneráveis
          </Link>
          <Link
            href="/inicio/linha-do-tempo"
            className="border-border bg-surface text-foreground inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-bold"
          >
            Linha do Tempo
          </Link>
          <a
            href="https://www.vl6.com.br/"
            target="_blank"
            rel="noreferrer"
            className="border-border bg-surface text-foreground inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-bold"
          >
            Site atual
          </a>
        </div>
      </article>
    </PublicShell>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { loadPublicHome } from '@/modules/public-home/lib/load-public-home';
import { PublicShell } from '@/modules/public-home/components/public-shell';

export const metadata: Metadata = { title: 'A Maçonaria · Portal VL6' };

/**
 * Correspondente pública da página "A Maçonaria" do vl6.com.br atual
 * (/amaconaria), vinculada para não quebrar o endereço no corte futuro.
 * O texto completo atual continua no Wix até Luís aprovar a migração.
 */
export default async function PublicMaconariaPage() {
  const data = await loadPublicHome();
  return (
    <PublicShell tenantNome={data.tenantNome} brasaoUrl={data.brasaoUrl} gestaoNome={data.gestaoVigente?.nome ?? null}>
      <article className="mx-auto w-full min-w-0 max-w-3xl">
        <p className="vl6-eyebrow">Portal VL6</p>
        <h1 className="font-display mt-1 break-words text-4xl font-semibold leading-tight">A Maçonaria</h1>
        <p className="text-muted mt-3 text-lg italic leading-relaxed">
          Maçonaria: tradição, valores e construção humana.
        </p>
        <div className="prose prose-slate prose-headings:font-display mt-6 max-w-none break-words">
          <p>
            A {data.tenantNome}, de Rio Verde (GO), é jurisdicionada à Grande Loja Maçônica do
            Estado de Goiás e reúne Irmãos em torno de fraternidade, aperfeiçoamento pessoal,
            família e serviço à comunidade.
          </p>
          <p>
            Conheça a vida da Loja pelas notícias, pela Palavra do Venerável e pela história das
            suas Gestões.
          </p>
        </div>
        <div className="mt-8 flex flex-wrap gap-2">
          <Link href="/inicio/noticias" className="bg-primary inline-flex min-h-11 items-center rounded-full px-5 text-sm font-bold text-white">
            Mais notícias
          </Link>
          <Link href="/inicio/gestoes" className="border-border bg-surface text-foreground inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-bold">
            Gestões e ex-Veneráveis
          </Link>
          <a href="https://www.vl6.com.br/amaconaria" target="_blank" rel="noreferrer" className="border-border bg-surface text-foreground inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-bold">
            Texto completo no site atual
          </a>
        </div>
      </article>
    </PublicShell>
  );
}

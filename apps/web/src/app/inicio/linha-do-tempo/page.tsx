import type { Metadata } from 'next';
import Link from 'next/link';
import { loadPublicGestoes } from '@/modules/public-home/lib/load-public-home';
import { formatPublicDate, PublicShell } from '@/modules/public-home/components/public-shell';

export const metadata: Metadata = { title: 'Linha do Tempo · Portal VL6' };

/**
 * Linha do Tempo pública a partir das Gestões cadastradas no Portal,
 * com cache e fallback em loadPublicGestoes para não derrubar por cota.
 */
export default async function PublicLinhaDoTempoPage() {
  const gestoes = [...(await loadPublicGestoes())].sort((a, b) =>
    a.periodoInicio.localeCompare(b.periodoInicio),
  );

  return (
    <PublicShell
      tenantNome="Loja Maçônica Verdadeira Luz nº 6"
      brasaoUrl="/branding/brasao.png"
      gestaoNome="2026/2027"
    >
      <p className="vl6-eyebrow">Portal VL6</p>
      <h1 className="font-display mt-1 break-words text-4xl font-semibold leading-tight">
        Linha do Tempo
      </h1>
      <p className="text-muted mt-2 max-w-2xl leading-relaxed">
        As Gestões da Verdadeira Luz nº 6 em ordem cronológica, direto do cadastro do Portal.
      </p>

      {gestoes.length === 0 ? (
        <p className="text-muted mt-6 text-sm leading-6">
          As Gestões cadastradas aparecem aqui assim que o cadastro estiver disponível neste
          endereço.
        </p>
      ) : (
        <ol className="border-accent/50 relative ml-3 mt-8 flex flex-col gap-6 border-l-2 pl-6">
          {gestoes.map((gestao) => (
            <li key={gestao.id} className="relative min-w-0">
              <span
                aria-hidden="true"
                className="bg-accent absolute -left-[1.95rem] top-1.5 h-3.5 w-3.5 rounded-full ring-4 ring-[#fbf8f1]"
              />
              <p className="text-accent text-xs font-extrabold uppercase tracking-wide">
                {formatPublicDate(gestao.periodoInicio)} a {formatPublicDate(gestao.periodoFim)}
                {gestao.vigente ? ' · vigente' : ''}
              </p>
              <h2 className="font-display mt-1 break-words text-2xl font-semibold">
                Gestão {gestao.nome}
              </h2>
              {gestao.veneravelNome && (
                <p className="text-muted mt-1 break-words">
                  {gestao.vigente ? 'Venerável Mestre' : 'Ex-Venerável Mestre'}:{' '}
                  <span className="text-foreground font-semibold">{gestao.veneravelNome}</span>
                </p>
              )}
            </li>
          ))}
        </ol>
      )}

      <div className="mt-8 flex flex-wrap gap-2">
        <Link
          href="/inicio/gestoes"
          className="bg-primary inline-flex min-h-11 items-center rounded-full px-5 text-sm font-bold text-white"
        >
          Gestões e ex-Veneráveis
        </Link>
        <Link
          href="/inicio"
          className="border-border bg-surface text-foreground inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-bold"
        >
          Voltar ao início
        </Link>
      </div>
    </PublicShell>
  );
}

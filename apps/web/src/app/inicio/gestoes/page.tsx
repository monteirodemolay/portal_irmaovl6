import type { Metadata } from 'next';
import Link from 'next/link';
import { loadPublicGestoes, loadPublicHome } from '@/modules/public-home/lib/load-public-home';
import { formatPublicDate, PublicShell } from '@/modules/public-home/components/public-shell';

export const metadata: Metadata = { title: 'Gestões e ex-Veneráveis · Portal VL6' };

/**
 * Gestões e ex-Veneráveis a partir do banco do Portal: cada Gestão
 * cadastrada, seu Venerável Mestre e a diretoria pública (só nome e
 * cargo, sem dados pessoais internos). No Portal privado, a mesma
 * história continua em /acervo/gestoes, com o acervo completo.
 */
export default async function PublicGestoesPage() {
  const [data, gestoes] = await Promise.all([loadPublicHome(), loadPublicGestoes()]);
  const vigente = gestoes.find((gestao) => gestao.vigente) ?? null;
  const anteriores = gestoes.filter((gestao) => !gestao.vigente);

  return (
    <PublicShell tenantNome={data.tenantNome} brasaoUrl={data.brasaoUrl} gestaoNome={data.gestaoVigente?.nome ?? null}>
      <p className="vl6-eyebrow">Portal VL6</p>
      <h1 className="font-display mt-1 break-words text-4xl font-semibold leading-tight">Gestões e ex-Veneráveis</h1>
      <p className="text-muted mt-2 max-w-2xl leading-relaxed">
        A Gestão vigente e as Gestões anteriores da {data.tenantNome}, com seus Veneráveis Mestres e
        diretorias, direto do cadastro do Portal.
      </p>

      {gestoes.length === 0 ? (
        <p className="text-muted mt-6 text-sm leading-6">
          As Gestões cadastradas no Portal aparecem aqui assim que o cadastro estiver disponível
          neste endereço.
        </p>
      ) : (
        <div className="mt-6 flex min-w-0 flex-col gap-4">
          {[...(vigente ? [vigente] : []), ...anteriores].map((gestao, index) => (
            <section
              key={gestao.id}
              id={
                gestao.vigente
                  ? 'gestao-vigente'
                  : index === (vigente ? 1 : 0)
                    ? 'ex-veneraveis'
                    : undefined
              }
              className={`border-border bg-surface min-w-0 scroll-mt-24 rounded-3xl border p-5 shadow-sm sm:p-6 ${gestao.vigente ? 'border-l-accent border-l-4' : ''}`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display break-words text-2xl font-semibold">
                  Gestão {gestao.nome}
                  {gestao.vigente ? ' · vigente' : ''}
                </h2>
                <p className="text-muted text-sm">
                  {formatPublicDate(gestao.periodoInicio)} a {formatPublicDate(gestao.periodoFim)}
                </p>
              </div>
              {gestao.veneravelNome && (
                <p className="mt-2 min-w-0">
                  <span className="text-accent block text-[10px] font-extrabold uppercase tracking-wide">
                    {gestao.vigente ? 'Venerável Mestre' : 'Ex-Venerável Mestre'}
                  </span>
                  <span className="font-display block break-words text-xl font-semibold">{gestao.veneravelNome}</span>
                </p>
              )}
              {gestao.diretoria.length > 0 && (
                <ul className="mt-4 grid min-w-0 grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
                  {gestao.diretoria.map((seat) => (
                    <li key={`${seat.cargo}-${seat.nome}`} className="flex min-w-0 flex-wrap gap-x-2 text-sm">
                      <span className="text-muted font-semibold">{seat.cargoLabel}:</span>
                      <span className="min-w-0 break-words">{seat.nome}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        <Link href="/inicio" className="border-border bg-surface text-foreground inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-bold">
          Voltar ao início
        </Link>
        <Link href="/login" className="border-border bg-surface text-foreground inline-flex min-h-11 items-center rounded-full border px-5 text-sm font-bold">
          Área do Irmão
        </Link>
      </div>
    </PublicShell>
  );
}

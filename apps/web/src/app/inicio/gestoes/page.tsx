import type { Metadata } from 'next';
import Link from 'next/link';
import { loadPublicGestoes } from '@/modules/public-home/lib/load-public-home';
import {
  formatPublicDate,
  PublicPageHeader,
  PublicShell,
} from '@/modules/public-home/components/public-shell';

export const metadata: Metadata = { title: 'Gestões anteriores · Verdadeira Luz nº 06' };

/**
 * Gestões cadastradas no Portal, remodeladas no padrão do modelo.
 * Funcionalidade preservada: vigente primeiro, Venerável e diretoria
 * pública só com nome e cargo. A Gestão vigente tem página própria em
 * /inicio/gestao.
 */
export default async function PublicGestoesPage() {
  const gestoes = await loadPublicGestoes();
  const ordenadas = [
    ...gestoes.filter((gestao) => gestao.vigente),
    ...gestoes.filter((gestao) => !gestao.vigente),
  ];

  return (
    <PublicShell>
      <PublicPageHeader
        crumb="Gestões anteriores"
        eyebrow="História da Oficina"
        titulo="Gestões e diretorias"
        resumo="A Gestão vigente e as anteriores da Verdadeira Luz nº 06, com seus Veneráveis Mestres e diretorias, direto do cadastro do Portal."
      />
      <section className="vl6-sec" style={{ paddingTop: 56 }}>
        <div className="vl6-wrap" style={{ maxWidth: 980 }}>
          {ordenadas.length === 0 ? (
            <p className="vl6-lead">
              As Gestões cadastradas aparecem aqui assim que o cadastro estiver disponível neste
              endereço. Enquanto isso, conheça os{' '}
              <Link href="/inicio/ex-veneraveis" className="font-bold underline">
                ex-Veneráveis
              </Link>
              .
            </p>
          ) : (
            <div className="flex flex-col gap-6">
              {ordenadas.map((gestao) => (
                <article
                  key={gestao.id}
                  className="vl6-card p-7 sm:p-9"
                  style={gestao.vigente ? { borderLeft: '4px solid #c9a24a' } : undefined}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <h2 className="vl6-h3" style={{ fontSize: 30 }}>
                      Gestão {gestao.nome}
                      {gestao.vigente ? ' · vigente' : ''}
                    </h2>
                    <p className="text-sm text-[#6b6656]">
                      {formatPublicDate(gestao.periodoInicio)} a {formatPublicDate(gestao.periodoFim)}
                    </p>
                  </div>
                  {gestao.veneravelNome && (
                    <p className="mt-4">
                      <span className="vl6-meta block">
                        {gestao.vigente ? 'Venerável Mestre' : 'Ex-Venerável Mestre'}
                      </span>
                      <span className="vl6-h3 mt-1 block">{gestao.veneravelNome}</span>
                    </p>
                  )}
                  {(gestao.comissoes?.length ?? 0) > 0 && (
                    <p className="mt-5 text-[15px]">
                      <strong className="text-[#13234f]">Comissões:</strong>{' '}
                      {gestao.comissoes.map((comissao) => comissao.nome).join(' · ')}
                    </p>
                  )}
                  {gestao.diretoria.length > 0 && (
                    <ul
                      className="mt-6 grid grid-cols-1 gap-x-8 gap-y-2.5 sm:grid-cols-2"
                      style={{ listStyle: 'none', margin: '24px 0 0', padding: 0 }}
                    >
                      {gestao.diretoria.map((seat) => (
                        <li key={`${seat.cargo}-${seat.nome}`} className="text-[15px]">
                          <strong className="text-[#13234f]">{seat.cargoLabel}:</strong> {seat.nome}
                        </li>
                      ))}
                    </ul>
                  )}
                  <Link
                    href={gestao.vigente ? '/inicio/gestao' : `/inicio/gestoes/${gestao.slug}`}
                    className="mt-7 inline-block font-bold text-[#9a7424]"
                  >
                    {gestao.vigente
                      ? 'Conheça a Gestão 2026/2027 →'
                      : 'Abrir a página desta Gestão →'}
                  </Link>
                </article>
              ))}
            </div>
          )}
          <div className="vl6-stackM mt-12 flex flex-wrap gap-3">
            <Link href="/inicio" className="vl6-btn vl6-btn-ghost">
              Voltar ao início
            </Link>
            <Link href="/login" className="vl6-btn">
              Área do Irmão
            </Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}

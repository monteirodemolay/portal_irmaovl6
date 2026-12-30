import Link from '@/components/link';
import type { PublicFamiliaLegadoItemDTO } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { hrefDaPessoa } from '@/lib/membership/portal-paths';
import { requireSession } from '@/lib/auth/require-session';
import { card, linkAcaoClaro, safe, selo, vazio } from '../../etapa2-ui';
import { FotoIrmao } from '../../foto-irmao';
import { PERFIL_COMUNIDADE } from '../../perfil-irmao-view';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Árvore da família · Portal do Irmão · Verdadeira Luz nº 06' };

const NOME_DA_GERACAO: Record<string, string> = {
  '-4': 'TRISAVÓS',
  '-3': 'BISAVÓS',
  '-2': 'AVÓS',
  '-1': 'PAIS, SOGROS E TIOS',
  '1': 'FILHOS, GENROS E SOBRINHOS',
  '2': 'NETOS',
  '3': 'BISNETOS',
};

type Item = PublicFamiliaLegadoItemDTO;

function No({ item }: { item: Item }) {
  const falecido = item.lifeStatus === 'deceased';
  const borda = falecido
    ? 'border-[#9aa1ab]'
    : item.isMacom
      ? 'border-[#c9a54a]'
      : 'border-[#e4dcc6]';
  const conteudo = (
    <>
      <span className={`rounded-full border-[3px] ${borda}`}>
        <FotoIrmao fotoUrl={item.fotoUrl} nome={item.nomeCompleto} tamanho="grande" />
      </span>
      <strong className="text-sm leading-tight text-[#0b1f3a] [overflow-wrap:anywhere]">
        {item.kind === 'member' ? 'Ir∴ ' : ''}
        {item.nomeCompleto.split(' ').slice(0, 2).join(' ')}
      </strong>
      <span className="-mt-1 text-xs text-[#5b6472]">
        {item.parentesco}
        {falecido ? ' · In Memoriam' : ''}
      </span>
    </>
  );
  const classe =
    'flex w-32 shrink-0 flex-col items-center gap-1.5 rounded-2xl px-1.5 py-2 text-center no-underline hover:bg-white';
  return (
    <Link href={hrefDaPessoa(item.kind, item.id)} className={classe}>
      {conteudo}
    </Link>
  );
}

/**
 * "Ver a árvore" (prévia aprovada por Luís em 21/12/2026): uma linha por
 * geração, dos mais antigos aos mais novos, com o mesmo recorte autorizado
 * do Perfil. No celular cada geração é uma faixa que se arrasta para o lado.
 */
export default async function ArvorePage({ params }: { params: Promise<{ memberId: string }> }) {
  const session = await requireSession();
  const { memberId } = await params;
  const container = createServerContainer();
  const resultado = await safe(() =>
    container.useCases.getPublicMemberProfile.execute(session.authContext, memberId),
  );
  const perfil = resultado?.ok ? resultado.value : null;

  if (!perfil) {
    return (
      <section className={card}>
        <span className={selo}>Árvore da família</span>
        <p className={vazio}>Esta árvore não está disponível para o seu acesso.</p>
      </section>
    );
  }

  const itens = Object.values(perfil.familia ?? {})
    .flat()
    .filter((p, i, lista) => lista.findIndex((q) => q.key === p.key) === i);
  const geracoes = [...new Set([0, ...itens.map((p) => p.geracao)])].sort((a, b) => a - b);
  const primeiroNome = perfil.nomeCompleto.split(' ')[0] ?? perfil.nomeCompleto;
  const maconsPorGeracao = new Set([0, ...itens.filter((p) => p.isMacom).map((p) => p.geracao)])
    .size;

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <Link href={`${PERFIL_COMUNIDADE}/${memberId}`} className={linkAcaoClaro}>
            ← Voltar ao perfil
          </Link>
          <h1 className="font-display m-0 mt-2 text-3xl font-bold text-[#0b1f3a] [overflow-wrap:anywhere]">
            Árvore da família de {perfil.nomeCompleto}
          </h1>
          <p className="m-0 mt-1 text-[15px] text-[#43536b]">
            Uma linha por geração, dos mais antigos aos mais novos.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 text-[13px] text-[#43536b]" aria-label="Legenda">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded-full border-2 border-[#c9a54a] bg-[#0b1f3a]" />
            Maçom ou paramaçônico
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded-full border-2 border-[#9aa1ab] bg-[#d9d6cf]" />
            In Memoriam
          </span>
        </div>
      </header>

      <section className={`${card} grid gap-1`}>
        {geracoes.map((g, indice) => {
          const daGeracao = itens.filter((p) => p.geracao === g);
          const conjuges =
            g === 0 ? daGeracao.filter((p) => /^(Cônjuge|Companheir)/i.test(p.parentesco)) : [];
          const resto = daGeracao.filter((p) => !conjuges.includes(p));
          return (
            <div key={g} className="grid gap-1">
              {indice > 0 ? (
                <div className="mx-auto h-6 w-0.5 bg-[#c9a54a]" aria-hidden="true" />
              ) : null}
              <p className="m-0 text-center text-xs font-extrabold tracking-[0.12em] text-[#8a6a1f]">
                {g === 0
                  ? `GERAÇÃO DE ${primeiroNome.toUpperCase()}`
                  : (NOME_DA_GERACAO[String(g)] ?? `GERAÇÃO ${g}`)}
              </p>
              <div className="flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:justify-center sm:overflow-visible">
                {g === 0 ? (
                  <div className="flex shrink-0 rounded-3xl bg-[#0b1f3a] px-1">
                    <div className="flex w-32 shrink-0 flex-col items-center gap-1.5 px-1.5 py-2 text-center">
                      <span className="rounded-full border-[3px] border-[#c9a54a]">
                        <FotoIrmao
                          fotoUrl={perfil.fotoUrl}
                          nome={perfil.nomeCompleto}
                          tamanho="grande"
                        />
                      </span>
                      <strong className="text-sm leading-tight text-white">{primeiroNome}</strong>
                      <span className="-mt-1 text-xs text-[#e9dcb8]">Este perfil</span>
                    </div>
                    {conjuges.map((p) => (
                      <Link
                        key={p.key}
                        href={hrefDaPessoa(p.kind, p.id)}
                        className="flex w-32 shrink-0 flex-col items-center gap-1.5 rounded-2xl px-1.5 py-2 text-center no-underline hover:bg-white/10"
                      >
                        <span className="rounded-full border-[3px] border-[#e4dcc6]">
                          <FotoIrmao fotoUrl={p.fotoUrl} nome={p.nomeCompleto} tamanho="grande" />
                        </span>
                        <strong className="text-sm leading-tight text-white">
                          {p.nomeCompleto.split(' ')[0]}
                        </strong>
                        <span className="-mt-1 text-xs text-[#e9dcb8]">{p.parentesco}</span>
                      </Link>
                    ))}
                  </div>
                ) : null}
                {resto.map((p) => (
                  <No key={p.key} item={p} />
                ))}
              </div>
            </div>
          );
        })}
        {itens.length === 0 ? (
          <p className={vazio}>Nenhum familiar autorizado para exibição.</p>
        ) : null}
      </section>

      {maconsPorGeracao > 1 ? (
        <p className="m-0 rounded-2xl border border-[#e4dcc6] bg-white p-4 text-[15px] text-[#43536b]">
          <strong className="text-[#0b1f3a]">{maconsPorGeracao} gerações de maçons</strong> nesta
          família.
        </p>
      ) : null}
      <p className="m-0 text-[13px] text-[#687386]">
        A árvore mostra o mesmo que o perfil: pessoas privadas e menores de idade ficam de fora.
      </p>
    </div>
  );
}

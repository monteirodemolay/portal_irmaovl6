import Link from '@/components/link';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { loadMemoriaLinhaDoTempo } from '@/modules/archive/lib/memoria-loaders';
import { MEMORIA_BASE, montarLinhaDoTempo } from '@/modules/archive/lib/memoria-portas';
import { card, formatarData, linkAcao, linkAtivo, safe, vazio } from '../../etapa2-ui';
import { CabecalhoPorta, TituloDoAno } from '../memoria-ui';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Linha do Tempo e Gestões · Memória da Loja · Portal do Irmão · Verdadeira Luz nº 06',
};

export default async function MemoriaLinhaDoTempoPage({
  searchParams,
}: {
  searchParams: Promise<{ ver?: string; ano?: string }>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const somenteGestoes = params.ver === 'gestoes';
  const entradas =
    (await safe(() => loadMemoriaLinhaDoTempo(createServerContainer(), session.authContext))) ?? [];
  const grupos = montarLinhaDoTempo(entradas, somenteGestoes);
  const base = `${MEMORIA_BASE}/linha-do-tempo`;

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <CabecalhoPorta
        nome="Linha do Tempo e Gestões"
        descricao="A história da Loja ano a ano. As faixas azuis marcam o começo de cada gestão."
      >
        <p className="m-0 mt-4 flex flex-wrap gap-2">
          <Link href={base} className={!somenteGestoes ? linkAtivo : linkAcao}>
            Linha do tempo
          </Link>
          <Link href={`${base}?ver=gestoes`} className={somenteGestoes ? linkAtivo : linkAcao}>
            Só as gestões
          </Link>
        </p>
        {grupos.length > 1 ? (
          <p className="m-0 mt-2 flex flex-wrap gap-2" aria-label="Ir para o ano">
            {grupos.map((g) => (
              <a key={g.ano} href={`#ano-${g.ano}`} className={linkAcao}>
                {g.ano}
              </a>
            ))}
          </p>
        ) : null}
      </CabecalhoPorta>

      {grupos.length === 0 ? (
        <section className={card}>
          <p className={vazio}>A linha do tempo ainda não tem gestões nem eventos passados.</p>
        </section>
      ) : (
        grupos.map((grupo) => (
          <section key={grupo.ano} id={`ano-${grupo.ano}`} className={`${card} grid gap-4`}>
            <TituloDoAno ano={grupo.ano} />
            <ol className="m-0 grid list-none gap-3 border-l-2 border-[#e7dfca] p-0 pl-5">
              {grupo.itens.map((e) =>
                e.tipo === 'gestao' ? (
                  <li
                    key={e.key}
                    className="relative flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#0b1f3a] p-4 text-white"
                  >
                    <span className="absolute -left-[29px] top-5 h-3.5 w-3.5 rounded-full border-2 border-white bg-[#0b1f3a] ring-1 ring-[#c9a54a]" />
                    <span className="min-w-0">
                      <span className="block text-xs font-extrabold uppercase tracking-wide text-[#f3d98b]">
                        {e.titulo}
                      </span>
                      <span className="font-display block text-xl font-bold">
                        {e.veneravel ? `Venerável Mestre: ${e.veneravel}` : 'Gestão'}
                      </span>
                      <span className="block text-sm text-[#cdd5e0]">{e.detalhe}</span>
                    </span>
                    {e.href ? (
                      <Link
                        href={e.href}
                        className="text-sm font-extrabold text-[#f3d98b] hover:underline"
                      >
                        Ver gestão
                      </Link>
                    ) : null}
                  </li>
                ) : (
                  <li
                    key={e.key}
                    className="relative min-w-0 rounded-2xl border border-[#e7dfca] bg-white p-4"
                  >
                    <span className="absolute -left-[29px] top-5 h-3.5 w-3.5 rounded-full border-2 border-white bg-[#c9a54a] ring-1 ring-[#c9a54a]" />
                    <span className="block text-sm text-[#43536b]">{formatarData(e.data)}</span>
                    {e.href ? (
                      <Link
                        href={e.href}
                        className="block font-extrabold text-[#0b1f3a] hover:underline"
                      >
                        {e.titulo}
                      </Link>
                    ) : (
                      <strong className="block text-[#0b1f3a]">{e.titulo}</strong>
                    )}
                    {e.detalhe ? (
                      <span className="block text-sm text-[#43536b]">{e.detalhe}</span>
                    ) : null}
                  </li>
                ),
              )}
            </ol>
          </section>
        ))
      )}
    </div>
  );
}

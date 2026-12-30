import Link from '@/components/link';
import { createServerContainer } from '@vl6/infra';
import { hrefDaPessoa } from '@/lib/membership/portal-paths';
import { requireSession } from '@/lib/auth/require-session';
import { loadLegadoDaLojaDTO } from '@/modules/family-legacy/lib/load-legado-da-loja';
import { card, safe, vazio } from '../etapa2-ui';
import { PERFIL_COMUNIDADE } from '../perfil-irmao-view';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Legado da Loja · Portal do Irmão · Verdadeira Luz nº 06' };

const ARVORE = '/admin/novo/teste-irmao/arvore';
const rotulo = 'm-0 text-xs font-extrabold tracking-[0.12em] text-[#8a6a1f]';

/**
 * Legado da Loja (prévia aprovada por Luís em 21/12/2026): famílias com mais
 * de um Irmão, gerações de maçons, padrinhos e afilhados e busca de parentes.
 * Só Irmãos logados; nada vai ao site público.
 */
export default async function LegadoDaLojaPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await requireSession();
  const { q } = await searchParams;
  const termo = q?.trim() ?? '';
  const dados = (await safe(() =>
    loadLegadoDaLojaDTO(createServerContainer(), session.authContext, termo),
  )) ?? {
    familias: [],
    padrinhos: [],
    encontrados: [],
  };

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      <header className="rounded-3xl bg-[#0b1f3a] px-5 pb-12 pt-8 text-white">
        <p className="m-0 text-xs font-extrabold tracking-[0.12em] text-[#c9a54a]">IRMÃOS</p>
        <h1 className="font-display m-0 mt-2 text-4xl font-bold leading-tight">Legado da Loja</h1>
        <p className="m-0 mt-2 text-base italic text-[#e9dcb8]">
          Fortalecendo Laços, Construindo o Futuro
        </p>
      </header>

      <form className={`${card} relative -mt-10 grid gap-2 !bg-white`} role="search">
        <label htmlFor="busca-parente" className="text-sm font-bold text-[#0b1f3a]">
          Buscar parente por nome ou sobrenome
        </label>
        <div className="flex flex-wrap gap-2">
          <input
            id="busca-parente"
            name="q"
            defaultValue={termo}
            className="min-h-11 min-w-0 flex-1 rounded-xl border border-[#d8cfb4] bg-white px-3 py-2 text-[15px] text-[#24344d]"
          />
          <button
            type="submit"
            className="min-h-11 rounded-full bg-[#0b1f3a] px-5 py-2 text-sm font-extrabold text-[#f3d98b]"
          >
            Buscar
          </button>
        </div>
        <p className="m-0 text-[13px] text-[#687386]">
          Acha Irmãos e também familiares de fora do Portal, como avós e bisavós.
        </p>
      </form>

      {termo ? (
        <section className={`${card} grid gap-2`}>
          <p className={rotulo}>RESULTADO PARA “{termo.toUpperCase()}”</p>
          {dados.encontrados.length === 0 ? (
            <p className={vazio}>Ninguém com esse nome no Legado.</p>
          ) : (
            <ul className="m-0 grid list-none gap-2 p-0">
              {dados.encontrados.map((e) => (
                <li
                  key={`${e.kind}:${e.id}`}
                  className="rounded-2xl border border-[#e4dcc6] bg-white p-3 text-[15px] text-[#24344d]"
                >
                  {e.kind === 'member' ? (
                    <Link
                      href={`${PERFIL_COMUNIDADE}/${e.id}`}
                      className="font-extrabold text-[#0b1f3a]"
                    >
                      Ir∴ {e.nome}
                    </Link>
                  ) : (
                    <Link
                      href={hrefDaPessoa(e.kind, e.id)}
                      className="font-extrabold text-[#0b1f3a] underline-offset-2 hover:underline"
                    >
                      {e.nome}
                    </Link>
                  )}
                  {e.parenteDe.length > 0 ? (
                    <span className="text-[#687386]"> · família de {e.parenteDe.join(', ')}</span>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      <p className={rotulo}>FAMÍLIAS DA LOJA</p>
      {dados.familias.length === 0 ? (
        <p className={vazio}>
          Ainda não há famílias com mais de um Irmão no Legado. Cada Irmão acrescenta os parentes no
          Meu perfil, parte Família.
        </p>
      ) : (
        <div className="grid min-w-0 gap-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))]">
          {dados.familias.map((f) => {
            const menor = Math.min(...f.pessoas.map((p) => p.geracao));
            return (
              <article key={f.referenciaMemberId} className={`${card} grid gap-3`}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-display m-0 text-2xl font-bold text-[#0b1f3a]">{f.titulo}</h2>
                  {f.geracoesDeMacons > 1 ? (
                    <span className="rounded-full bg-[#c9a54a] px-2.5 py-0.5 text-xs font-extrabold text-[#0b1f3a]">
                      {f.geracoesDeMacons} gerações de maçons
                    </span>
                  ) : (
                    <span className="rounded-full bg-[#efe4c4] px-2.5 py-0.5 text-xs font-extrabold text-[#0b1f3a]">
                      {f.irmaos} Irmãos
                    </span>
                  )}
                </div>
                <ul className="m-0 grid list-none gap-1.5 p-0 text-sm">
                  {f.pessoas
                    .filter((p) => p.macom)
                    .map((p) => (
                      <li
                        key={`${p.kind}:${p.id}`}
                        style={{ paddingLeft: `${(p.geracao - menor) * 14}px` }}
                      >
                        {p.geracao > menor ? (
                          <span className="font-extrabold text-[#c9a54a]">↳ </span>
                        ) : null}
                        {p.kind === 'member' ? (
                          <Link
                            href={`${PERFIL_COMUNIDADE}/${p.id}`}
                            className="font-extrabold text-[#0b1f3a]"
                          >
                            Ir∴ {p.nome}
                          </Link>
                        ) : (
                          <Link
                            href={hrefDaPessoa(p.kind, p.id)}
                            className="font-extrabold text-[#0b1f3a] underline-offset-2 hover:underline"
                          >
                            {p.nome}
                          </Link>
                        )}
                        {p.falecido ? <span className="text-[#5b6472]"> · In Memoriam</span> : null}
                      </li>
                    ))}
                </ul>
                <Link
                  href={`${ARVORE}/${f.referenciaMemberId}`}
                  className="inline-flex min-h-11 items-center text-sm font-extrabold text-[#8a6a1f] underline decoration-[#c9a227] decoration-2 underline-offset-4"
                >
                  Ver a árvore
                </Link>
              </article>
            );
          })}
        </div>
      )}

      {dados.padrinhos.length > 0 ? (
        <section className={`${card} grid gap-3`}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display m-0 text-2xl font-bold text-[#0b1f3a]">
              Padrinhos e afilhados
            </h2>
            <span className="rounded-full bg-[#0b1f3a] px-2.5 py-0.5 text-xs font-extrabold text-white">
              Filiação maçônica
            </span>
          </div>
          <ul className="m-0 grid list-none gap-2 p-0">
            {dados.padrinhos.map((p) => (
              <li key={p.padrinho.id} className="flex flex-wrap items-center gap-2 text-sm">
                <Link
                  href={`${PERFIL_COMUNIDADE}/${p.padrinho.id}`}
                  className="inline-flex min-h-10 items-center rounded-full border border-[#e4dcc6] bg-white px-3 font-extrabold text-[#0b1f3a]"
                >
                  {p.padrinho.nome.split(' ').slice(0, 2).join(' ')}
                </Link>
                <span aria-label="apresentou" className="font-extrabold text-[#c9a54a]">
                  →
                </span>
                {p.afilhados.map((a) => (
                  <Link
                    key={a.id}
                    href={`${PERFIL_COMUNIDADE}/${a.id}`}
                    className="inline-flex min-h-10 items-center rounded-full border border-[#e4dcc6] bg-white px-3 font-extrabold text-[#0b1f3a]"
                  >
                    {a.nome.split(' ').slice(0, 2).join(' ')}
                  </Link>
                ))}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Ligação com a Constelação e com o cadastro (revisão de 23/12/2026):
          quem chega ao Legado acha o próximo passo sem voltar ao menu. */}
      <p className="m-0 flex flex-wrap gap-2">
        <Link
          href="/admin/novo/teste-irmao/meu-perfil?editar=familia"
          className="inline-flex min-h-11 items-center rounded-full border border-[#d8c98f] bg-white px-4 text-sm font-extrabold text-[#0b1f3a] hover:border-[#c9a54a]"
        >
          Cadastrar a minha família
        </Link>
        <Link
          href="/admin/novo/teste-irmao/memoria/constelacao"
          className="inline-flex min-h-11 items-center rounded-full border border-[#d8c98f] bg-white px-4 text-sm font-extrabold text-[#0b1f3a] hover:border-[#c9a54a]"
        >
          Ver as ligações na Constelação
        </Link>
      </p>

      <p className="m-0 rounded-xl bg-[#f1ede3] px-3.5 py-2.5 text-[13px] text-[#43536b]">
        Só entram laços autorizados pelos Irmãos. Esta página fica só para Irmãos logados, fora do
        site público.
      </p>
    </div>
  );
}

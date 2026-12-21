import Link from '@/components/link';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import {
  buscarPessoas,
  caminhoMaisCurto,
  chaveNo,
  lerChaveNo,
  type GrafoConstelacao,
  type NoConstelacao,
} from '@/modules/constelacao/lib/grafo-constelacao';
import { loadGrafoConstelacao } from '@/modules/constelacao/lib/load-grafo-constelacao';
import { card, linkPrimario, safe, texto, titulo, vazio } from '../../../etapa2-ui';
import {
  AvatarNo,
  CONSTELACAO_BASE,
  COR_LIGACAO,
  hrefDoNo,
  meuMemberId,
  VoltarConstelacao,
} from '../constelacao-ui';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Como nos ligamos · Constelação · Portal do Irmão · Verdadeira Luz nº 06',
};

interface Escolha {
  no: NoConstelacao | null;
  opcoes: NoConstelacao[];
  texto: string;
}

function escolher(grafo: GrafoConstelacao | null, nome: string, chave: string | null): Escolha {
  if (!grafo) return { no: null, opcoes: [], texto: nome };
  if (nome) {
    const achados = buscarPessoas(grafo, nome);
    const exato = achados.find((n) => n.nome.toLowerCase() === nome.toLowerCase());
    if (exato || achados.length === 1) return { no: exato ?? achados[0]!, opcoes: [], texto: nome };
    return { no: null, opcoes: achados, texto: nome };
  }
  const k = lerChaveNo(chave);
  const no = k ? (grafo.nos.get(chaveNo(k.tipo, k.id)) ?? null) : null;
  return { no, opcoes: [], texto: no?.nome ?? '' };
}

export default async function CaminhoPage({
  searchParams,
}: {
  searchParams: Promise<{ de?: string; para?: string; a?: string; b?: string }>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const container = createServerContainer();
  const [grafo, eu] = await Promise.all([
    safe(() => loadGrafoConstelacao(container, session.authContext)),
    meuMemberId(container, session),
  ]);
  const a = escolher(
    grafo,
    params.a?.trim() ?? '',
    params.de ?? (eu ? chaveNo('member', eu) : null),
  );
  const b = escolher(grafo, params.b?.trim() ?? '', params.para ?? null);
  const passos = grafo && a.no && b.no ? caminhoMaisCurto(grafo, a.no.key, b.no.key) : null;

  const hrefCom = (lado: 'de' | 'para', no: NoConstelacao) => {
    const q = new URLSearchParams();
    const outro = lado === 'de' ? b.no : a.no;
    q.set(lado, no.key);
    if (outro) q.set(lado === 'de' ? 'para' : 'de', outro.key);
    return `${CONSTELACAO_BASE}/caminho?${q.toString()}`;
  };

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <section className={card}>
        <p className="m-0 text-sm text-[#43536b]">
          <VoltarConstelacao /> / Como nos ligamos
        </p>
        <h1 className={`${titulo} mt-3`}>Como nos ligamos</h1>
        <p className={texto}>
          Escolha dois Irmãos. A Constelação mostra o caminho mais curto entre eles.
        </p>
        <form
          method="get"
          className="mt-4 grid min-w-0 gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        >
          <label className="grid gap-1 text-sm font-extrabold text-[#0b1f3a]">
            Primeiro Irmão
            <input
              type="search"
              name="a"
              defaultValue={a.texto}
              placeholder="Nome"
              className="min-h-11 rounded-full border border-[#d8c98f] bg-white px-4 text-[15px] font-normal"
            />
          </label>
          <label className="grid gap-1 text-sm font-extrabold text-[#0b1f3a]">
            Segundo Irmão
            <input
              type="search"
              name="b"
              defaultValue={b.texto}
              placeholder="Nome"
              className="min-h-11 rounded-full border border-[#d8c98f] bg-white px-4 text-[15px] font-normal"
            />
          </label>
          <button type="submit" className={linkPrimario}>
            Ver o caminho
          </button>
        </form>
      </section>

      {(
        [
          ['de', a],
          ['para', b],
        ] as const
      ).map(([lado, e]) =>
        e.opcoes.length ? (
          <section key={lado} className={card}>
            <p className="m-0 font-extrabold text-[#0b1f3a]">
              Qual {lado === 'de' ? 'primeiro' : 'segundo'} Irmão você quis dizer?
            </p>
            <div className="mt-3 grid min-w-0 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {e.opcoes.map((n) => (
                <Link
                  key={n.key}
                  href={hrefCom(lado, n)}
                  className="flex min-w-0 items-center gap-3 rounded-2xl border border-[#e7dfca] bg-white p-3 hover:border-[#c9a54a]"
                >
                  <AvatarNo no={n} />
                  <span className="min-w-0">
                    <strong className="block text-[#0b1f3a]">{n.nome}</strong>
                    <span className="block text-sm text-[#43536b]">{n.detalhe}</span>
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ) : e.texto && !e.no ? (
          <section key={lado} className={card}>
            <p className={vazio}>Ninguém chamado “{e.texto}” na Constelação. Confira a grafia.</p>
          </section>
        ) : null,
      )}

      {a.no && b.no ? (
        <section className={card}>
          {passos === null ? (
            <p className={vazio}>
              Não encontrei um caminho entre {a.no.nome} e {b.no.nome} com as ligações que você pode
              ver.
            </p>
          ) : passos.length === 0 ? (
            <p className={vazio}>Os dois nomes são da mesma pessoa.</p>
          ) : (
            <>
              <h2 className="font-display m-0 text-2xl font-bold text-[#0b1f3a]">
                Ligados em {passos.length} {passos.length === 1 ? 'passo' : 'passos'}
              </h2>
              <ol className="m-0 mt-4 grid list-none gap-0 p-0">
                <li>
                  <Link
                    href={hrefDoNo(a.no, [])}
                    className="flex min-w-0 items-center gap-3 rounded-2xl border-2 border-[#0b1f3a] bg-white p-3"
                  >
                    <AvatarNo no={a.no} />
                    <strong className="text-[#0b1f3a]">{a.no.nome}</strong>
                  </Link>
                </li>
                {passos.map((p) => (
                  <li key={`${p.de.key}-${p.para.key}`} className="grid gap-0">
                    <span
                      className="ml-7 border-l-4 py-2 pl-4 text-sm font-extrabold"
                      style={{ borderColor: COR_LIGACAO[p.tipo], color: COR_LIGACAO[p.tipo] }}
                    >
                      {p.para.tipo === 'gestao'
                        ? `${p.rotulo} na gestão`
                        : p.para.tipo === 'evento'
                          ? `${p.rotulo} em`
                          : `${p.rotulo}:`}
                    </span>
                    <Link
                      href={hrefDoNo(p.para, [])}
                      className="flex min-w-0 items-center gap-3 rounded-2xl border-2 border-[#0b1f3a] bg-white p-3"
                    >
                      <AvatarNo no={p.para} />
                      <span className="min-w-0">
                        <strong className="block text-[#0b1f3a]">{p.para.nome}</strong>
                        {p.para.detalhe ? (
                          <span className="block text-sm text-[#43536b]">{p.para.detalhe}</span>
                        ) : null}
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </>
          )}
          <p className={texto}>
            O caminho usa só ligações que você já pode ver. Se a família de um Irmão estiver oculta,
            o caminho passa por outras ligações.
          </p>
        </section>
      ) : null}
    </div>
  );
}

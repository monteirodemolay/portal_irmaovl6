import Link from '@/components/link';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import {
  buscarPessoas,
  chaveNo,
  ligacoesDe,
  lerChaveNo,
  proximaTrilha,
  ROTULO_TIPO_LIGACAO,
  TIPOS_LIGACAO,
  type TipoLigacao,
} from '@/modules/constelacao/lib/grafo-constelacao';
import { loadGrafoConstelacao } from '@/modules/constelacao/lib/load-grafo-constelacao';
import {
  card,
  linkAcao,
  linkAtivo,
  linkPrimario,
  safe,
  texto,
  titulo,
  vazio,
} from '../../../etapa2-ui';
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
  title: 'Ligações · Constelação · Portal do Irmão · Verdadeira Luz nº 06',
};

const NO_MAXIMO_NA_ORBITA = 12;

export default async function LigacoesPage({
  searchParams,
}: {
  searchParams: Promise<{ centro?: string; trilha?: string; tipo?: string; q?: string }>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const container = createServerContainer();
  const [grafo, eu] = await Promise.all([
    safe(() => loadGrafoConstelacao(container, session.authContext)),
    meuMemberId(container, session),
  ]);
  const meuKey = eu ? chaveNo('member', eu) : null;
  const pedido = lerChaveNo(params.centro);
  const centroKey = pedido ? chaveNo(pedido.tipo, pedido.id) : meuKey;
  const centro = centroKey ? (grafo?.nos.get(centroKey) ?? null) : null;
  const tipo = TIPOS_LIGACAO.includes(params.tipo as TipoLigacao)
    ? (params.tipo as TipoLigacao)
    : null;
  const trilhaAnterior = (params.trilha ?? '')
    .split(',')
    .filter((k) => k && grafo?.nos.has(k))
    .slice(-5);
  const trilha = centro ? proximaTrilha(trilhaAnterior, centro.key) : trilhaAnterior;
  const grupos = grafo && centro ? ligacoesDe(grafo, centro.key, tipo) : [];
  const todas = grupos.flatMap((g) => g.ligacoes);
  const naOrbita = todas.slice(0, NO_MAXIMO_NA_ORBITA);
  const termo = params.q?.trim() ?? '';
  const achados = grafo && termo ? buscarPessoas(grafo, termo) : [];

  const hrefTipo = (t: TipoLigacao | null) => {
    const q = new URLSearchParams();
    if (centro) q.set('centro', centro.key);
    if (trilhaAnterior.length) q.set('trilha', trilhaAnterior.join(','));
    if (t) q.set('tipo', t);
    return `${CONSTELACAO_BASE}/ligacoes?${q.toString()}`;
  };

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <section className={card}>
        <p className="m-0 text-sm text-[#43536b]">
          <VoltarConstelacao /> / Ligações
        </p>
        <h1 className={`${titulo} mt-3`}>Ligações</h1>
        <p className={texto}>Toque em um Irmão para colocá-lo no centro.</p>
        <form method="get" className="mt-4 flex min-w-0 flex-wrap gap-2">
          <input
            type="search"
            name="q"
            defaultValue={termo}
            placeholder="Trocar o Irmão do centro"
            aria-label="Trocar o Irmão do centro"
            className="min-h-11 min-w-[12rem] flex-1 rounded-full border border-[#d8c98f] bg-white px-4 text-[15px] text-[#0b1f3a]"
          />
          {centro ? <input type="hidden" name="centro" value={centro.key} /> : null}
          <button type="submit" className={linkPrimario}>
            Buscar
          </button>
          <Link
            href={`${CONSTELACAO_BASE}/caminho${centro && centro.key !== meuKey ? `?para=${encodeURIComponent(centro.key)}` : ''}`}
            className={linkAcao}
          >
            Como nos ligamos
          </Link>
        </form>
        {trilha.length > 1 ? (
          <p className="m-0 mt-3 text-sm text-[#43536b]">
            Caminho:{' '}
            {trilha.map((k, i) => {
              const n = grafo!.nos.get(k)!;
              const ultimo = i === trilha.length - 1;
              return (
                <span key={k}>
                  {i > 0 ? ' › ' : ''}
                  {ultimo ? (
                    <strong className="text-[#0b1f3a]">{n.nome}</strong>
                  ) : (
                    <Link
                      href={hrefDoNo(n, trilha.slice(0, i))}
                      className="font-extrabold text-[#0b1f3a] hover:underline"
                    >
                      {n.nome}
                    </Link>
                  )}
                </span>
              );
            })}
          </p>
        ) : null}
      </section>

      {termo ? (
        <section className={card}>
          {achados.length ? (
            <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {achados.map((n) => (
                <Link
                  key={n.key}
                  href={hrefDoNo(n, [])}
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
          ) : (
            <p className={vazio}>Ninguém com esse nome na Constelação. Confira a grafia.</p>
          )}
        </section>
      ) : null}

      {!centro ? (
        <section className={card}>
          <p className={vazio}>
            Digite o nome de um Irmão acima para começar. Seu login ainda não está ligado a um
            cadastro de Irmão, por isso não começo por você.
          </p>
        </section>
      ) : (
        <>
          <section className={`${card} grid gap-4`}>
            <div className="flex min-w-0 flex-wrap items-center gap-4 rounded-2xl bg-[#0b1f3a] p-4 text-white">
              <AvatarNo no={centro} />
              <span className="min-w-0 flex-[1_1_11rem]">
                <strong className="font-display block text-2xl font-bold">{centro.nome}</strong>
                <span className="block text-sm text-[#f3d98b]">
                  {[
                    centro.detalhe,
                    `${todas.length} ${todas.length === 1 ? 'ligação' : 'ligações'}`,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </span>
              {centro.tipo === 'member' ? (
                <Link
                  href={`/admin/novo/teste-irmao/comunidade/${centro.id}`}
                  className="inline-flex min-h-10 items-center rounded-full border border-[#d8c98f] px-4 text-sm font-extrabold text-[#f3d98b] hover:bg-white/10"
                >
                  Abrir o Perfil
                </Link>
              ) : null}
            </div>
            <p className="m-0 flex flex-wrap gap-2" aria-label="Tipo de ligação">
              <Link href={hrefTipo(null)} className={!tipo ? linkAtivo : linkAcao}>
                Todas
              </Link>
              {TIPOS_LIGACAO.map((t) => (
                <Link
                  key={t}
                  href={hrefTipo(t)}
                  aria-current={tipo === t ? 'page' : undefined}
                  className={tipo === t ? linkAtivo : linkAcao}
                >
                  {ROTULO_TIPO_LIGACAO[t]}
                </Link>
              ))}
            </p>

            {naOrbita.length ? (
              <div className="relative hidden h-[600px] overflow-hidden rounded-3xl border border-[#e7dfca] bg-white lg:block">
                <div className="absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#e7dfca]" />
                <div className="absolute left-1/2 top-1/2 h-[280px] w-[280px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[#efe7d2]" />
                <div className="absolute left-1/2 top-1/2 flex h-36 w-36 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full bg-[#0b1f3a] p-3 text-center text-white shadow-[0_0_0_6px_#f1ead6]">
                  <strong className="text-sm leading-tight">{centro.nome}</strong>
                </div>
                {naOrbita.map((l, i) => {
                  const angulo = (i / naOrbita.length) * 2 * Math.PI - Math.PI / 2;
                  const x = Math.round(Math.cos(angulo) * 250);
                  const y = Math.round(Math.sin(angulo) * 240);
                  return (
                    <Link
                      key={`${l.tipo}-${l.no.key}-${l.rotulo}`}
                      href={hrefDoNo(l.no, trilha)}
                      style={{
                        left: `calc(50% + ${x}px)`,
                        top: `calc(50% + ${y}px)`,
                        borderColor: COR_LIGACAO[l.tipo],
                      }}
                      className="absolute w-44 -translate-x-1/2 -translate-y-1/2 rounded-2xl border-2 bg-white px-3 py-2 text-center shadow-[0_6px_16px_rgba(11,31,58,0.08)] hover:bg-[#f7f1df]"
                    >
                      <span
                        style={{ color: COR_LIGACAO[l.tipo] }}
                        className="block text-xs font-extrabold uppercase tracking-wide"
                      >
                        {l.rotulo}
                      </span>
                      <span className="block text-sm font-extrabold leading-tight text-[#0b1f3a]">
                        {l.no.nome}
                      </span>
                    </Link>
                  );
                })}
              </div>
            ) : null}
          </section>

          {grupos.length ? (
            grupos.map((g) => (
              <section key={g.tipo} className={card}>
                <h2
                  className="m-0 text-sm font-extrabold uppercase tracking-wide"
                  style={{ color: COR_LIGACAO[g.tipo] }}
                >
                  {g.rotulo} · {g.ligacoes.length}
                </h2>
                <ul className="m-0 mt-3 grid list-none gap-2 p-0 sm:grid-cols-2 lg:grid-cols-3">
                  {g.ligacoes.map((l) => (
                    <li key={`${l.no.key}-${l.rotulo}`}>
                      <Link
                        href={hrefDoNo(l.no, trilha)}
                        className="flex min-h-11 min-w-0 items-center gap-3 rounded-2xl border border-[#e7dfca] bg-white p-3 hover:border-[#c9a54a]"
                      >
                        <AvatarNo no={l.no} />
                        <span className="min-w-0">
                          <strong className="block text-[#0b1f3a]">{l.no.nome}</strong>
                          <span className="block text-sm text-[#43536b]">
                            {[
                              l.rotulo,
                              l.no.tipo === 'gestao' || l.no.tipo === 'evento'
                                ? l.no.detalhe
                                : null,
                            ]
                              .filter(Boolean)
                              .join(' · ')}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))
          ) : (
            <section className={card}>
              <p className={vazio}>
                Nenhuma ligação {tipo ? 'deste tipo ' : ''}para {centro.nome} ainda. Os laços de
                família e padrinhos entram pelo Editar perfil, no Legado da família.
              </p>
            </section>
          )}
        </>
      )}
    </div>
  );
}

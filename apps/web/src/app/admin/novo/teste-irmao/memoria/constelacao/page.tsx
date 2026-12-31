import Link from '@/components/link';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { buscarPessoas, chaveNo } from '@/modules/constelacao/lib/grafo-constelacao';
import { loadGrafoConstelacao } from '@/modules/constelacao/lib/load-grafo-constelacao';
import { card, linkPrimario, safe, texto, vazio } from '../../etapa2-ui';
import { CabecalhoPorta } from '../memoria-ui';
import { AvatarNo, CONSTELACAO_BASE, hrefDoNo, meuMemberId } from './constelacao-ui';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Constelação · Memória da Loja · Portal do Irmão · Verdadeira Luz nº 06',
};

// Constelação refeita (fase 3, aprovada por Luís em 21/12/2026): entrada
// com Ligações, Como nos ligamos e Lembranças.
export default async function ConstelacaoPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const container = createServerContainer();
  const [grafo, eu] = await Promise.all([
    safe(() => loadGrafoConstelacao(container, session.authContext)),
    meuMemberId(container, session),
  ]);
  const termo = params.q?.trim() ?? '';
  const achados = grafo && termo ? buscarPessoas(grafo, termo) : [];
  const nos = grafo ? [...grafo.nos.values()] : [];
  const totalIrmaos = nos.filter((n) => n.tipo === 'member').length;
  const totalLigacoes = grafo?.arestas.length ?? 0;
  const totalGestoes = nos.filter((n) => n.tipo === 'gestao').length;
  const meuHref =
    eu && grafo?.nos.has(chaveNo('member', eu))
      ? `${CONSTELACAO_BASE}/ligacoes?centro=${encodeURIComponent(chaveNo('member', eu))}`
      : null;

  const portas = [
    {
      href: meuHref ?? `${CONSTELACAO_BASE}/ligacoes`,
      titulo: 'Ligações',
      texto:
        'Um Irmão no centro e, em volta, família, padrinhos, gestões e cerimônias. Toque em qualquer ligação para ir até ela.',
    },
    {
      href: `${CONSTELACAO_BASE}/caminho`,
      titulo: 'Como nos ligamos',
      texto:
        'Escolha dois Irmãos e veja o caminho entre eles: parentesco, padrinho, mesma gestão ou mesma cerimônia.',
    },
    {
      href: `${CONSTELACAO_BASE}/lembrancas`,
      titulo: 'Lembranças',
      texto: 'Escolha um ano e as fotos e eventos daquele tempo passam na tela.',
    },
  ];

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <CabecalhoPorta
        nome="Constelação"
        descricao="Irmãos, famílias, padrinhos, gestões e cerimônias, tudo ligado. Escolha um Irmão e veja com quem e com o que ele se conecta."
      >
        <div className="mt-4 grid min-w-0 !grid-cols-3 gap-2 sm:max-w-md">
          {[
            [totalIrmaos, 'Irmãos'],
            [totalLigacoes, 'ligações'],
            [totalGestoes, 'gestões'],
          ].map(([n, rotulo]) => (
            <div key={rotulo} className="rounded-2xl bg-[#0b1f3a] p-3 text-white">
              <strong className="block text-xl">{n}</strong>
              <span className="text-xs uppercase tracking-wide text-[#f3d98b]">{rotulo}</span>
            </div>
          ))}
        </div>
        <form method="get" className="mt-4 flex min-w-0 flex-wrap gap-2">
          <input
            type="search"
            name="q"
            defaultValue={termo}
            placeholder="Começar por um Irmão: digite o nome"
            aria-label="Começar por um Irmão"
            className="min-h-11 min-w-[12rem] flex-1 rounded-full border border-[#d8c98f] bg-white px-4 text-[15px] text-[#0b1f3a]"
          />
          <button type="submit" className={linkPrimario}>
            Buscar
          </button>
          {meuHref ? (
            <Link href={meuHref} className={linkPrimario}>
              Começar por mim
            </Link>
          ) : null}
        </form>
      </CabecalhoPorta>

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

      <section className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-3">
        {portas.map((p) => (
          <Link
            key={p.titulo}
            href={p.href}
            className={`${card} grid content-start gap-2 hover:border-[#c9a54a]`}
          >
            <strong className="font-display text-2xl font-bold text-[#0b1f3a]">{p.titulo}</strong>
            <span className={`${texto} mt-0`}>{p.texto}</span>
          </Link>
        ))}
      </section>
    </div>
  );
}

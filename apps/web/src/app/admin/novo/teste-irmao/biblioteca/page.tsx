import Link from '@/components/link';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { AddToLibraryCartButton } from '@/modules/library/components/library-cart';
import {
  card,
  formatarData,
  linkAcao,
  linkAtivo,
  linkPrimario,
  safe,
  selo,
  texto,
  titulo,
  vazio,
} from '../etapa2-ui';
import { normalizar } from '../etapas-ui';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Biblioteca · Portal do Irmão · Verdadeira Luz nº 06',
};

const FILTROS = [
  { chave: 'todos', rotulo: 'Todos' },
  { chave: 'disponiveis', rotulo: 'Disponíveis' },
  { chave: 'emprestimos', rotulo: 'Meus empréstimos' },
  { chave: 'digital', rotulo: 'Digital' },
] as const;
const STATUS: Record<string, string> = {
  solicitado: 'Aguardando aprovação',
  aprovado: 'Aprovado para retirada',
  retirado: 'Em poder do Irmão',
  atrasado: 'Devolução atrasada',
  devolvido: 'Devolvido',
  recusado: 'Não autorizado',
  cancelado: 'Cancelado',
};

// Etapa 3 aprovada: catálogo, exemplares e empréstimos reais vinculados,
// busca por título, autor ou assunto e pedido pelo carrinho existente.
export default async function BibliotecaIrmaoPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; filtro?: string }>;
}) {
  const session = await requireSession();
  const ctx = session.authContext;
  const params = await searchParams;
  const filtro = FILTROS.some((f) => f.chave === params.filtro) ? params.filtro! : 'todos';
  const termo = params.q?.trim() ?? '';
  const podeLer = hasPermission(ctx, 'libraryItem:read');
  const container = createServerContainer();
  const [itens, categorias, exemplares, emprestimos] = podeLer
    ? await Promise.all([
        safe(() => container.repositories.libraryItem.listByTenant(ctx.tenantId)),
        safe(() => container.useCases.listLibraryCategories.execute(ctx)),
        safe(() => container.repositories.libraryCirculation.listCopiesByTenant(ctx.tenantId)),
        safe(() =>
          container.repositories.libraryCirculation.listLoansByUser(ctx.tenantId, ctx.uid),
        ),
      ])
    : [null, null, null, null];
  const categoria = new Map((categorias ?? []).map((c) => [c.id, c.nome]));
  const disponiveis = new Map<string, number>();
  for (const exemplar of exemplares ?? []) {
    if (exemplar.situacao === 'disponivel')
      disponiveis.set(exemplar.libraryItemId, (disponiveis.get(exemplar.libraryItemId) ?? 0) + 1);
  }
  const itemPorId = new Map((itens ?? []).map((item) => [item.id, item]));
  const ativos = (emprestimos ?? []).filter((e) =>
    ['solicitado', 'aprovado', 'retirado', 'atrasado'].includes(e.statusEmprestimo),
  );
  const vencidos = ativos.filter((e) => e.statusEmprestimo === 'atrasado');
  let obras = [...(itens ?? [])].filter((item) => !item.deletedAt && item.ativo);
  const maisBaixados = obras
    .filter((i) => i.contagemDownloads > 0)
    .sort((a, b) => b.contagemDownloads - a.contagemDownloads)
    .slice(0, 5);
  const maisRetirados = obras
    .filter((i) => (i.contagemEmprestimos ?? 0) > 0)
    .sort((a, b) => (b.contagemEmprestimos ?? 0) - (a.contagemEmprestimos ?? 0))
    .slice(0, 5);
  if (termo) {
    const busca = normalizar(termo);
    obras = obras.filter((item) =>
      normalizar(
        [
          item.titulo,
          item.autor,
          item.sinopse,
          categoria.get(item.categoriaId),
          ...(item.palavrasChave ?? []),
        ]
          .filter(Boolean)
          .join(' '),
      ).includes(busca),
    );
  }
  if (filtro === 'disponiveis')
    obras = obras.filter(
      (item) => item.formato === 'digital' || (disponiveis.get(item.id) ?? 0) > 0,
    );
  if (filtro === 'digital')
    obras = obras.filter((item) => item.formato === 'digital' || item.formato === 'fisico_digital');
  obras.sort((a, b) => (a.titulo ?? '').localeCompare(b.titulo ?? '', 'pt-BR'));

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <section className={card}>
        <span className={selo}>Biblioteca da Loja</span>
        <h1 className={`${titulo} mt-3`}>Biblioteca</h1>
        <p className={texto}>Buscar, pedir e acompanhar empréstimos em um só caminho.</p>
        <form method="get" className="mt-4 flex min-w-0 flex-wrap gap-2">
          <input
            type="search"
            name="q"
            defaultValue={termo}
            placeholder="Buscar por título, autor ou assunto"
            aria-label="Buscar na Biblioteca"
            className="min-h-11 min-w-0 flex-1 rounded-full border border-[#d8c98f] bg-white px-4 text-[15px] text-[#0b1f3a]"
          />
          {filtro !== 'todos' ? <input type="hidden" name="filtro" value={filtro} /> : null}
          <button type="submit" className={linkPrimario}>
            Buscar
          </button>
        </form>
        <p className="m-0 mt-3 flex flex-wrap gap-2">
          {FILTROS.map((f) => (
            <Link
              key={f.chave}
              href={`/admin/novo/teste-irmao/biblioteca?filtro=${f.chave}${termo ? `&q=${encodeURIComponent(termo)}` : ''}`}
              aria-current={filtro === f.chave ? 'page' : undefined}
              className={filtro === f.chave ? linkAtivo : linkAcao}
            >
              {f.rotulo}
            </Link>
          ))}
          <Link href="/acervo/biblioteca/carrinho" className={linkAcao}>
            Carrinho de empréstimos
          </Link>
        </p>
      </section>

      {!podeLer ? (
        <section className={card}>
          <p className={vazio}>A Biblioteca não está liberada para o seu acesso.</p>
        </section>
      ) : (
        <>
          <section className="min-w-0 rounded-3xl bg-[#0b1f3a] p-5 text-white shadow-[0_18px_45px_rgba(11,31,58,0.18)]">
            <span className="text-xs font-extrabold uppercase tracking-wide text-[#f3d98b]">
              Meus empréstimos
            </span>
            <h2 className="font-display mt-2 text-2xl font-bold">
              {vencidos.length
                ? `${vencidos.length} devolução(ões) atrasada(s)`
                : ativos.length
                  ? `${ativos.length} empréstimo(s) em andamento`
                  : 'Nenhum empréstimo em andamento'}
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-[#dbe4f3]">
              Prazo, retirada e devolução ficam reunidos aqui e no caminho completo dos seus
              empréstimos.
            </p>
            {ativos.length ? (
              <div className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
                {ativos.slice(0, 6).map((emprestimo) => (
                  <article key={emprestimo.id} className="min-w-0 rounded-2xl bg-white/10 p-4">
                    <strong className="block [overflow-wrap:anywhere]">
                      {itemPorId.get(emprestimo.libraryItemId)?.titulo ?? 'Obra da Biblioteca'}
                    </strong>
                    <span className="mt-1 block text-sm text-[#dbe4f3]">
                      {STATUS[emprestimo.statusEmprestimo] ?? emprestimo.statusEmprestimo} ·
                      devolução {formatarData(emprestimo.dueAt) ?? 'a confirmar'}
                    </span>
                  </article>
                ))}
              </div>
            ) : null}
            <Link
              href="/acervo/biblioteca/emprestimos"
              className="mt-4 inline-flex min-h-11 items-center rounded-full bg-[#c9a45c] px-5 text-sm font-extrabold text-[#0b1f3a]"
            >
              Acompanhar empréstimos
            </Link>
          </section>

          {filtro === 'todos' && !termo && (maisBaixados.length || maisRetirados.length) ? (
            <section className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
              <MaisProcurados
                nome="Mais baixados"
                itens={maisBaixados.map((i) => ({ ...i, total: i.contagemDownloads }))}
              />
              <MaisProcurados
                nome="Mais retirados"
                itens={maisRetirados.map((i) => ({ ...i, total: i.contagemEmprestimos ?? 0 }))}
              />
            </section>
          ) : null}

          {filtro !== 'emprestimos' ? (
            obras.length ? (
              <section className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {obras.map((item) => {
                  const fisico = item.formato !== 'digital';
                  const livres = disponiveis.get(item.id) ?? 0;
                  return (
                    <article
                      key={item.id}
                      className={`${card} grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-3`}
                    >
                      {item.capaUrl ? (
                        <img
                          src={item.capaUrl}
                          alt={`Capa de ${item.titulo ?? 'obra'}`}
                          loading="lazy"
                          className="h-44 w-full rounded-2xl bg-[#f7f1df] object-contain"
                        />
                      ) : (
                        <div className="font-display flex h-32 items-end rounded-2xl bg-gradient-to-br from-[#0b1f3a] to-[#8a6d12] p-4 text-xl font-bold text-[#f7f1df]">
                          {categoria.get(item.categoriaId) ?? 'Biblioteca'}
                        </div>
                      )}
                      <p className="m-0 flex flex-wrap gap-2">
                        <span className={selo}>
                          {fisico
                            ? livres
                              ? `${livres} disponível(is)`
                              : 'Emprestado'
                            : 'Acesso digital'}
                        </span>
                        {categoria.get(item.categoriaId) ? (
                          <span className={linkAcao}>{categoria.get(item.categoriaId)}</span>
                        ) : null}
                      </p>
                      <div className="min-w-0">
                        <h2 className="font-display text-xl font-bold leading-tight text-[#0b1f3a] [overflow-wrap:anywhere]">
                          {item.titulo ?? 'Publicação'}
                        </h2>
                        <p className={texto}>
                          {item.autor ?? 'Autoria não informada'}
                          {item.anoPublicacao ? ` · ${item.anoPublicacao}` : ''}
                          {item.quantidadeAvaliacoes
                            ? ` · nota ${((item.somaAvaliacoes ?? 0) / item.quantidadeAvaliacoes).toFixed(1).replace('.', ',')} (${item.quantidadeAvaliacoes})`
                            : ''}
                        </p>
                        {item.sinopse ? (
                          <p className={`${texto} line-clamp-3`}>{item.sinopse}</p>
                        ) : null}
                      </div>
                      <div className="flex min-w-0 flex-wrap gap-2">
                        <Link href={`/acervo/biblioteca/${item.id}`} className={linkPrimario}>
                          Ver obra
                        </Link>
                        {fisico && livres > 0 ? (
                          <AddToLibraryCartButton itemId={item.id} title={item.titulo ?? 'obra'} />
                        ) : null}
                      </div>
                    </article>
                  );
                })}
              </section>
            ) : (
              <section className={card}>
                <p className={vazio}>Nenhuma obra encontrada neste recorte.</p>
              </section>
            )
          ) : null}
        </>
      )}
    </div>
  );
}

function MaisProcurados({
  nome,
  itens,
}: {
  nome: string;
  itens: { id: string; titulo?: string | null; total: number }[];
}) {
  if (itens.length === 0) return null;
  return (
    <div className={card}>
      <h2 className="font-display m-0 text-xl font-bold text-[#0b1f3a]">{nome}</h2>
      <ol className="m-0 mt-3 grid list-none gap-1 p-0">
        {itens.map((item, i) => (
          <li key={item.id}>
            <Link
              href={`/acervo/biblioteca/${item.id}`}
              className="flex min-h-11 min-w-0 items-center justify-between gap-3 text-[15px] font-bold text-[#0b1f3a] hover:underline"
            >
              <span className="min-w-0 [overflow-wrap:anywhere]">
                {i + 1}. {item.titulo ?? 'Publicação'}
              </span>
              <span className="shrink-0 text-[#43536b]">{item.total}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

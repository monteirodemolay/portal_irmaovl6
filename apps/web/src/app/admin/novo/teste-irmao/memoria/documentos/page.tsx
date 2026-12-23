import Link from '@/components/link';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { loadMemoriaDocumentos } from '@/modules/archive/lib/memoria-loaders';
import {
  anosDisponiveis,
  contarPorCategoria,
  filtrarDocumentos,
  MEMORIA_BASE,
} from '@/modules/archive/lib/memoria-portas';
import {
  card,
  formatarData,
  linkAcao,
  linkAtivo,
  linkPrimario,
  safe,
  vazio,
} from '../../etapa2-ui';
import { CabecalhoPorta } from '../memoria-ui';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Documentos · Memória da Loja · Portal do Irmão · Verdadeira Luz nº 06',
};

function hrefFiltro(f: { tipo?: string; ano?: number; q?: string }): string {
  const q = new URLSearchParams();
  if (f.tipo) q.set('tipo', f.tipo);
  if (f.ano) q.set('ano', String(f.ano));
  if (f.q) q.set('q', f.q);
  const s = q.toString();
  return `${MEMORIA_BASE}/documentos${s ? `?${s}` : ''}`;
}

export default async function MemoriaDocumentosPage({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string; ano?: string; q?: string }>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const todos = (await safe(() => loadMemoriaDocumentos(createServerContainer(), session))) ?? [];
  const categorias = contarPorCategoria(todos);
  const tipo = categorias.some(([nome]) => nome === params.tipo) ? params.tipo : undefined;
  const anos = anosDisponiveis(todos.map((d) => d.data));
  const ano = anos.find((a) => String(a) === params.ano);
  const termo = params.q?.trim() || undefined;
  const lista = filtrarDocumentos(todos, { categoria: tipo, ano, termo });

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <CabecalhoPorta
        nome="Documentos"
        descricao="Atas, balaústres, pranchas e arquivos históricos, separados por tipo e por ano."
      >
        <form method="get" className="mt-4 flex min-w-0 flex-wrap gap-2">
          <input
            type="search"
            name="q"
            defaultValue={termo}
            placeholder="Buscar pelo título ou pela descrição"
            aria-label="Buscar documento"
            className="min-h-11 min-w-[12rem] flex-1 rounded-full border border-[#d8c98f] bg-white px-4 text-[15px] text-[#0b1f3a]"
          />
          {tipo ? <input type="hidden" name="tipo" value={tipo} /> : null}
          {ano ? <input type="hidden" name="ano" value={ano} /> : null}
          <button type="submit" className={linkPrimario}>
            Buscar
          </button>
        </form>
        <p className="m-0 mt-3 flex flex-wrap gap-2" aria-label="Tipo de documento">
          <Link href={hrefFiltro({ ano, q: termo })} className={!tipo ? linkAtivo : linkAcao}>
            Todos · {todos.length}
          </Link>
          {categorias.map(([nome, total]) => (
            <Link
              key={nome}
              href={hrefFiltro({ tipo: nome, ano, q: termo })}
              aria-current={tipo === nome ? 'page' : undefined}
              className={tipo === nome ? linkAtivo : linkAcao}
            >
              {nome} · {total}
            </Link>
          ))}
        </p>
        {anos.length > 1 ? (
          <p className="m-0 mt-2 flex flex-wrap gap-2" aria-label="Ano">
            <Link href={hrefFiltro({ tipo, q: termo })} className={!ano ? linkAtivo : linkAcao}>
              Todos os anos
            </Link>
            {anos.map((a) => (
              <Link
                key={a}
                href={hrefFiltro({ tipo, ano: a, q: termo })}
                aria-current={ano === a ? 'page' : undefined}
                className={ano === a ? linkAtivo : linkAcao}
              >
                {a}
              </Link>
            ))}
          </p>
        ) : null}
      </CabecalhoPorta>

      <section className={card}>
        {lista.length ? (
          <ul className="m-0 grid list-none gap-0 p-0">
            {lista.map((doc) => (
              <li
                key={doc.id}
                className="grid min-w-0 grid-cols-[44px_minmax(0,1fr)] items-center gap-3 border-t border-[#efe7d2] py-3 first:border-t-0 sm:grid-cols-[44px_minmax(0,1fr)_auto]"
              >
                <span className="flex h-12 w-11 items-center justify-center rounded-lg bg-[#f7f1df] text-[11px] font-extrabold text-[#8a6d12]">
                  {doc.formato}
                </span>
                <span className="min-w-0">
                  <strong className="block text-[#0b1f3a]">{doc.titulo}</strong>
                  <span className="block text-sm text-[#43536b]">
                    {[doc.categoria, formatarData(doc.data), doc.contexto]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </span>
                <a
                  href={doc.href}
                  target="_blank"
                  rel="noopener"
                  className={`${linkAcao} col-start-2 justify-self-start sm:col-start-auto`}
                >
                  Abrir
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className={vazio}>
            Nenhum documento neste recorte. Cada Irmão vê só o que já pode ver no Acervo.
          </p>
        )}
      </section>
    </div>
  );
}

import Link from 'next/link';
import { requireSession } from '@/lib/auth/require-session';
import { createServerContainer } from '@vl6/infra';
import {
  ARCHIVE_SEARCH_KIND_LABELS,
  loadArchiveSearchResults,
  matchesArchiveSearch,
  type ArchiveSearchKind,
} from '@/modules/archive/lib/search-archive';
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
import { AbasEtapas } from '../etapas-ui';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Memória da Loja · Portal do Irmão · Verdadeira Luz nº 06',
};
const FILTROS: Array<{
  chave: string;
  rotulo: string;
  kind?: ArchiveSearchKind;
}> = [
  { chave: 'tudo', rotulo: 'Tudo' },
  { chave: 'fotografias', rotulo: 'Fotografias', kind: 'fotografia' },
  { chave: 'documentos', rotulo: 'Documentos', kind: 'documento' },
  { chave: 'eventos', rotulo: 'Eventos', kind: 'evento' },
  { chave: 'noticias', rotulo: 'Notícias', kind: 'noticia' },
  { chave: 'biblioteca', rotulo: 'Biblioteca', kind: 'biblioteca' },
];

// Etapa 4 aprovada: busca única sobre fontes reais já autorizadas.
// Galeria, Arquivos e Downloads entram como recortes, sem apagar registros.
export default async function MemoriaIrmaoPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; filtro?: string }>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const filtro = FILTROS.find((f) => f.chave === params.filtro) ?? FILTROS[0]!;
  const termo = params.q?.trim() ?? '';
  const resultados =
    (await safe(() =>
      loadArchiveSearchResults(session.authContext, createServerContainer(), session.role),
    )) ?? [];
  const filtrados = resultados
    .filter((item) => !filtro.kind || item.kind === filtro.kind)
    .filter((item) => matchesArchiveSearch(item, termo))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 60);
  const atalhos = [
    {
      href: '/acervo/linha-do-tempo',
      titulo: 'Linha do Tempo',
      texto: 'Marcos ligados aos registros da Memória.',
    },
    {
      href: '/acervo/constelacao',
      titulo: 'Constelação de Memórias',
      texto: 'Ligações entre Irmãos, Gestões, eventos e registros.',
    },
    {
      href: '/acervo/colecoes',
      titulo: 'Coleções',
      texto: 'Conjuntos organizados da história da Loja.',
    },
    {
      href: '/acervo/exposicoes',
      titulo: 'Exposições',
      texto: 'Percursos de memória preparados para visita.',
    },
    {
      href: '/acervo/contribuir',
      titulo: 'Contribuir com a Memória',
      texto: 'Enviar foto ou documento para conferência.',
    },
    {
      href: '/admin/novo/teste-irmao/comunidade?filtro=in-memoriam',
      titulo: 'In Memoriam',
      texto: 'Homenagem, família e legado dos Irmãos.',
    },
  ];
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <section className={card}>
        <span className={selo}>Memória da Loja</span>
        <h1 className={`${titulo} mt-3`}>Memória da Loja</h1>
        <p className={texto}>
          Documento, fotografia, coleção, exposição e história em uma busca única, tudo vinculado.
        </p>
        <div className="mt-4">
          <AbasEtapas ativa="/admin/novo/teste-irmao/memoria" />
        </div>
        <form method="get" className="mt-4 flex min-w-0 flex-wrap gap-2">
          <input
            type="search"
            name="q"
            defaultValue={termo}
            placeholder="Buscar pessoa, Gestão, evento, documento ou foto"
            aria-label="Buscar na Memória da Loja"
            className="min-h-11 min-w-0 flex-1 rounded-full border border-[#d8c98f] bg-white px-4 text-[15px] text-[#0b1f3a]"
          />
          {filtro.chave !== 'tudo' ? (
            <input type="hidden" name="filtro" value={filtro.chave} />
          ) : null}
          <button type="submit" className={linkPrimario}>
            Buscar
          </button>
        </form>
        <p className="m-0 mt-3 flex flex-wrap gap-2">
          {FILTROS.map((f) => (
            <Link
              key={f.chave}
              href={`/admin/novo/teste-irmao/memoria?filtro=${f.chave}${termo ? `&q=${encodeURIComponent(termo)}` : ''}`}
              aria-current={filtro.chave === f.chave ? 'page' : undefined}
              className={filtro.chave === f.chave ? linkAtivo : linkAcao}
            >
              {f.rotulo}
            </Link>
          ))}
        </p>
      </section>
      {filtrados.length ? (
        <section className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtrados.map((item) => (
            <article
              key={item.compositeId}
              className={`${card} grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-3`}
            >
              {item.imageUrl ? (
                <img
                  src={item.imageUrl}
                  alt=""
                  loading="lazy"
                  className="h-44 w-full rounded-2xl object-cover"
                />
              ) : (
                <div className="font-display flex h-32 items-end rounded-2xl bg-gradient-to-br from-[#0b1f3a] to-[#8a6d12] p-4 text-xl font-bold text-[#f7f1df]">
                  {ARCHIVE_SEARCH_KIND_LABELS[item.kind]}
                </div>
              )}
              <span className={`${selo} justify-self-start`}>
                {ARCHIVE_SEARCH_KIND_LABELS[item.kind]}
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-xl font-bold leading-tight text-[#0b1f3a] [overflow-wrap:anywhere]">
                  {item.title}
                </h2>
                <p className={`${texto} line-clamp-3`}>{item.description}</p>
                {formatarData(item.createdAt) ? (
                  <p className={texto}>{formatarData(item.createdAt)}</p>
                ) : null}
              </div>
              <Link href={item.href} className={`${linkPrimario} justify-self-start`}>
                Abrir registro
              </Link>
            </article>
          ))}
        </section>
      ) : (
        <section className={card}>
          <p className={vazio}>
            Nenhum registro encontrado neste recorte. Item restrito continua restrito.
          </p>
        </section>
      )}
      <section className={card}>
        <h2 className={titulo}>Caminhos da Memória</h2>
        <div className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
          {atalhos.map((atalho) => (
            <Link
              key={atalho.href}
              href={atalho.href}
              className="min-w-0 rounded-2xl bg-[#f7f1df] p-4 hover:bg-[#f1e7cd]"
            >
              <strong className="block text-[#0b1f3a]">{atalho.titulo}</strong>
              <span className="mt-1 block text-sm leading-relaxed text-[#43536b]">
                {atalho.texto}
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

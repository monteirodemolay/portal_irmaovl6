import Link from 'next/link';
import { requireSession } from '@/lib/auth/require-session';
import { createServerContainer } from '@vl6/infra';
import {
  ARCHIVE_SEARCH_KIND_LABELS,
  loadArchiveSearchResults,
  matchesArchiveSearch,
  type ArchiveSearchKind,
} from '@/modules/archive/lib/search-archive';
import { loadMemoriaAlbuns, loadMemoriaDocumentos } from '@/modules/archive/lib/memoria-loaders';
import { MEMORIA_BASE, resumoAlbum } from '@/modules/archive/lib/memoria-portas';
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
import { CapaOuMarca } from './memoria-ui';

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

interface Porta {
  href: string;
  titulo: string;
  texto: string;
  rodape: string;
  futura?: boolean;
}

// Etapa 4 aprovada: busca única sobre fontes reais já autorizadas.
// Fase 2 (21/12/2026): sem busca, a página abre nas portas da Memória.
export default async function MemoriaIrmaoPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; filtro?: string }>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const filtro = FILTROS.find((f) => f.chave === params.filtro) ?? FILTROS[0]!;
  const termo = params.q?.trim() ?? '';
  const buscando = Boolean(termo) || filtro.chave !== 'tudo';
  const container = createServerContainer();

  const resultados = buscando
    ? ((await safe(() => loadArchiveSearchResults(session.authContext, container, session.role))) ??
      [])
    : [];
  const filtrados = resultados
    .filter((item) => !filtro.kind || item.kind === filtro.kind)
    .filter((item) => matchesArchiveSearch(item, termo))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 60);

  const [albuns, documentos] = buscando
    ? [[], []]
    : await Promise.all([
        safe(() => loadMemoriaAlbuns(container, session)).then((v) => v ?? []),
        safe(() => loadMemoriaDocumentos(container, session)).then((v) => v ?? []),
      ]);
  const totalVideos = albuns.reduce((soma, a) => soma + a.videos, 0);
  const recentes = [
    ...albuns.map((a) => ({
      key: a.key,
      href: a.href,
      titulo: a.titulo,
      data: a.data,
      capa: a.capa,
      detalhe: resumoAlbum(a),
      rotulo: 'Fotos',
    })),
    ...documentos.map((d) => ({
      key: d.id,
      href: d.href,
      titulo: d.titulo,
      data: d.data,
      capa: null as string | null,
      detalhe: 'documento',
      rotulo: d.categoria,
    })),
  ]
    .sort((a, b) => b.data.getTime() - a.data.getTime())
    .slice(0, 4);

  const portas: Porta[] = [
    {
      href: `${MEMORIA_BASE}/fotos`,
      titulo: 'Fotos e vídeos',
      texto: 'Álbuns por evento, do mais novo ao mais antigo.',
      rodape: `${albuns.length} ${albuns.length === 1 ? 'álbum' : 'álbuns'}${totalVideos ? ` · ${totalVideos} ${totalVideos === 1 ? 'vídeo' : 'vídeos'}` : ''}`,
    },
    {
      href: `${MEMORIA_BASE}/documentos`,
      titulo: 'Documentos',
      texto: 'Atas, balaústres, pranchas e arquivos históricos.',
      rodape: `${documentos.length} ${documentos.length === 1 ? 'documento' : 'documentos'}`,
    },
    {
      href: `${MEMORIA_BASE}/linha-do-tempo`,
      titulo: 'Linha do Tempo e Gestões',
      texto: 'A história da Loja ano a ano, com cada gestão.',
      rodape: 'Eventos e gestões',
    },
    {
      href: `${MEMORIA_BASE}/pessoas`,
      titulo: 'Pessoas',
      texto: 'Irmãos de hoje e de ontem, com cargos e registros.',
      rodape: 'Liga ao Perfil e ao Legado',
    },
    {
      href: `${MEMORIA_BASE}/constelacao`,
      titulo: 'Constelação',
      texto: 'Como os Irmãos, famílias, gestões e cerimônias se ligam.',
      rodape: 'Ligações, caminhos e lembranças',
    },
    {
      href: '/acervo/colecoes',
      titulo: 'Coleções e Exposições',
      texto: 'Seleções temáticas montadas pela Loja.',
      rodape: 'Versão nova em breve',
      futura: true,
    },
  ];
  const outrosCaminhos = [
    { href: '/admin/novo/teste-irmao/contribuir', titulo: 'Contribuir com fotos' },
    { href: '/acervo/exposicoes', titulo: 'Exposições' },
    { href: '/admin/novo/teste-irmao/comunidade?filtro=in-memoriam', titulo: 'In Memoriam' },
  ];

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <section className={card}>
        <span className={selo}>Memória e Conhecimento</span>
        <h1 className={`${titulo} mt-3`}>Memória da Loja</h1>
        <p className={texto}>
          Tudo o que a Loja guardou, em um só lugar: fotos, vídeos, documentos, a história das
          gestões e os Irmãos que fizeram parte dela.
        </p>
        <form method="get" className="mt-4 flex min-w-0 flex-wrap gap-2">
          <input
            type="search"
            name="q"
            defaultValue={termo}
            placeholder="Buscar foto, documento, evento ou Irmão"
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
        {buscando ? (
          <p className="m-0 mt-3 flex flex-wrap gap-2">
            {FILTROS.map((f) => (
              <Link
                key={f.chave}
                href={`${MEMORIA_BASE}?filtro=${f.chave}${termo ? `&q=${encodeURIComponent(termo)}` : ''}`}
                aria-current={filtro.chave === f.chave ? 'page' : undefined}
                className={filtro.chave === f.chave ? linkAtivo : linkAcao}
              >
                {f.rotulo}
              </Link>
            ))}
            <Link href={MEMORIA_BASE} className={linkAcao}>
              Voltar às portas
            </Link>
          </p>
        ) : null}
      </section>

      {buscando ? (
        filtrados.length ? (
          <section className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtrados.map((item) => (
              <article
                key={item.compositeId}
                className={`${card} grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-3`}
              >
                <CapaOuMarca
                  src={item.imageUrl ?? null}
                  rotulo={ARCHIVE_SEARCH_KIND_LABELS[item.kind]}
                />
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
        )
      ) : (
        <>
          <section className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {portas.map((porta) => (
              <Link
                key={porta.titulo}
                href={porta.href}
                className={
                  porta.futura
                    ? 'grid min-w-0 content-start gap-2 rounded-3xl border border-dashed border-[#c9a54a] bg-[#f7f1df] p-5 hover:bg-[#f1e7cd]'
                    : `${card} grid content-start gap-2 hover:border-[#c9a54a]`
                }
              >
                <strong className="font-display text-2xl font-bold leading-tight text-[#0b1f3a]">
                  {porta.titulo}
                </strong>
                <span className="text-[15px] leading-relaxed text-[#43536b]">{porta.texto}</span>
                <span className="text-sm font-extrabold text-[#8a6d12]">{porta.rodape}</span>
              </Link>
            ))}
          </section>

          {recentes.length ? (
            <section className={card}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className={titulo}>Chegou recentemente</h2>
                <Link
                  href={`${MEMORIA_BASE}/fotos`}
                  className="text-sm font-extrabold text-[#8a6d12] hover:underline"
                >
                  Ver todos os álbuns
                </Link>
              </div>
              <div className="mt-4 grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {recentes.map((r) => (
                  <Link
                    key={r.key}
                    href={r.href}
                    className="grid min-w-0 content-start gap-2 rounded-2xl border border-[#e7dfca] bg-white p-2 hover:border-[#c9a54a]"
                  >
                    <CapaOuMarca src={r.capa} rotulo={r.rotulo} />
                    <span className="px-2 font-extrabold text-[#0b1f3a]">{r.titulo}</span>
                    <span className="px-2 pb-2 text-sm text-[#43536b]">
                      {[formatarData(r.data), r.detalhe].filter(Boolean).join(' · ')}
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          <section className={card}>
            <h2 className={titulo}>Outros caminhos</h2>
            <p className="m-0 mt-3 flex flex-wrap gap-2">
              {outrosCaminhos.map((c) => (
                <Link key={c.href} href={c.href} className={linkAcao}>
                  {c.titulo}
                </Link>
              ))}
            </p>
          </section>
        </>
      )}
    </div>
  );
}

import Link from '@/components/link';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { MEMORIA_BASE } from '@/modules/archive/lib/memoria-portas';
import { card, linkAcao, safe, texto } from '../../etapa2-ui';
import { CabecalhoPorta, CapaOuMarca, TituloDoAno } from '../memoria-ui';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Coleções e Exposições · Memória da Loja · Portal do Irmão · Verdadeira Luz nº 06',
};

// Coleções e Exposições (fase 4, aprovada por Luís em 21/12/2026). Só o
// que a Gestão publicou, pelos mesmos casos de uso das telas antigas.
export default async function ColecoesPage() {
  const session = await requireSession();
  const ctx = session.authContext;
  const container = createServerContainer();
  const [exposicoes, colecoes] = await Promise.all([
    safe(() => container.useCases.listPublishedArchiveExhibitions.execute(ctx)).then(
      (v) => v ?? [],
    ),
    safe(() => container.useCases.listPublishedArchiveCollections.execute(ctx)).then(
      (v) => v ?? [],
    ),
  ]);
  // Quem monta coleções e exposições vê o caminho para a tela de montagem
  // (revisão de 23/12/2026); os demais Irmãos só veem o que foi publicado.
  const podeMontarColecao = hasPermission(ctx, 'archiveCollection:read');
  const podeMontarExposicao = hasPermission(ctx, 'archiveExhibition:read');
  const nadaPublicado = exposicoes.length === 0 && colecoes.length === 0;

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <CabecalhoPorta
        nome="Coleções e Exposições"
        descricao="Histórias montadas pela Loja com fotos, documentos e livros do Acervo."
      />

      {nadaPublicado ? (
        <section className={card}>
          <TituloDoAno ano="Ainda em preparação" />
          <p className={texto}>
            A Loja ainda não publicou coleções nem exposições. Quando publicar, elas aparecem aqui,
            com as fotos, os documentos e os livros de cada história.
          </p>
          {podeMontarColecao || podeMontarExposicao ? (
            <p className="m-0 mt-4 flex flex-wrap gap-2">
              {podeMontarExposicao ? (
                <Link href="/admin/acervo/exposicoes" className={linkAcao}>
                  Montar uma exposição
                </Link>
              ) : null}
              {podeMontarColecao ? (
                <Link href="/admin/acervo/colecoes" className={linkAcao}>
                  Montar uma coleção
                </Link>
              ) : null}
            </p>
          ) : null}
        </section>
      ) : null}

      {exposicoes.length ? (
        <section className={`${card} grid gap-4`}>
          <TituloDoAno ano="Exposições" />
          {exposicoes.length ? (
            <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {exposicoes.map((e) => (
                <Link
                  key={e.id}
                  href={`${MEMORIA_BASE}/colecoes/exposicao/${e.slug}`}
                  className="grid min-w-0 content-start gap-2 rounded-2xl border border-[#e7dfca] bg-white p-2 hover:border-[#c9a54a]"
                >
                  <CapaOuMarca src={e.capaUrl} rotulo="Exposição" />
                  <span className="px-2 text-[11px] font-extrabold uppercase tracking-wide text-[#8a6d12]">
                    Exposição · {e.secoes.length} {e.secoes.length === 1 ? 'parte' : 'partes'}
                  </span>
                  <span className="font-display px-2 text-xl font-bold leading-tight text-[#0b1f3a]">
                    {e.titulo}
                  </span>
                  {e.descricaoEditorial || e.curadoPor ? (
                    <span className="line-clamp-3 px-2 pb-2 text-sm text-[#43536b]">
                      {[e.descricaoEditorial, e.curadoPor ? `Curadoria de ${e.curadoPor}.` : null]
                        .filter(Boolean)
                        .join(' ')}
                    </span>
                  ) : null}
                </Link>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      {colecoes.length ? (
        <section className={`${card} grid gap-4`}>
          <TituloDoAno ano="Coleções" />
          {colecoes.length ? (
            <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {colecoes.map((c) => (
                <Link
                  key={c.id}
                  href={`${MEMORIA_BASE}/colecoes/colecao/${c.slug}`}
                  className="grid min-w-0 content-start gap-1 rounded-2xl border border-[#e7dfca] bg-white p-4 hover:border-[#c9a54a]"
                >
                  <strong className="text-[#0b1f3a]">{c.titulo}</strong>
                  <span className="text-sm text-[#43536b]">
                    {c.itemIds.length} {c.itemIds.length === 1 ? 'item' : 'itens'}
                  </span>
                </Link>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      <section className="flex min-w-0 flex-wrap items-center justify-between gap-4 rounded-3xl bg-[#0b1f3a] p-5 text-white">
        <span className="min-w-0">
          <strong className="font-display block text-2xl font-bold">
            Tem uma foto ou documento da história da Loja?
          </strong>
          <span className="block text-sm text-[#cdd5e0]">
            Mande pelo Contribuir. Fotos de evento vão direto para o álbum.
          </span>
        </span>
        <Link
          href="/admin/novo/teste-irmao/contribuir"
          className="inline-flex min-h-11 items-center rounded-full bg-[#c9a54a] px-5 text-sm font-extrabold text-[#0b1f3a]"
        >
          Contribuir
        </Link>
      </section>
    </div>
  );
}

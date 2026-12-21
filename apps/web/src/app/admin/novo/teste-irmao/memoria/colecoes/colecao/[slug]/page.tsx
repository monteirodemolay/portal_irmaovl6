import Link from '@/components/link';
import { notFound } from 'next/navigation';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { MEMORIA_BASE } from '@/modules/archive/lib/memoria-portas';
import {
  resolveArchiveItem,
  type ResolvedArchiveItem,
} from '@/modules/archive/lib/resolve-archive-item';
import { card, linkAcao, selo, texto, titulo, vazio } from '../../../../etapa2-ui';
import { ItemDoAcervo } from '../../colecoes-ui';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Coleção · Memória da Loja · Portal do Irmão · Verdadeira Luz nº 06',
};

export default async function ColecaoPage({ params }: { params: Promise<{ slug: string }> }) {
  const session = await requireSession();
  const { slug } = await params;
  const container = createServerContainer();
  const colecao = await container.useCases.getArchiveCollectionBySlug.execute(
    session.authContext,
    slug,
  );
  if (!colecao || !colecao.publicado) notFound();
  const itens = (
    await Promise.all(
      colecao.itemIds.map((id) =>
        resolveArchiveItem(id, session.authContext, container, session.role).catch(() => null),
      ),
    )
  ).filter((i): i is ResolvedArchiveItem => i !== null);

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <section className={card}>
        <p className="m-0 text-sm text-[#43536b]">
          <Link
            href={`${MEMORIA_BASE}/colecoes`}
            className="font-extrabold text-[#8a6d12] hover:underline"
          >
            Coleções e Exposições
          </Link>{' '}
          / Coleção
        </p>
        <span className={`${selo} mt-3`}>Coleção</span>
        <h1 className={`${titulo} mt-3`}>{colecao.titulo}</h1>
        <p className={texto}>
          {[
            colecao.descricaoEditorial,
            colecao.curadoPor ? `Curadoria de ${colecao.curadoPor}.` : null,
            `${itens.length} ${itens.length === 1 ? 'item' : 'itens'}.`,
          ]
            .filter(Boolean)
            .join(' ')}
        </p>
      </section>
      <section className={card}>
        {itens.length ? (
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {itens.map((item) => (
              <ItemDoAcervo key={item.compositeId} item={item} />
            ))}
          </div>
        ) : (
          <p className={vazio}>Nenhum item desta coleção está liberado para o seu acesso.</p>
        )}
      </section>
      <p className="m-0">
        <Link href={`${MEMORIA_BASE}/colecoes`} className={linkAcao}>
          Voltar às coleções
        </Link>
      </p>
    </div>
  );
}

import Link from '@/components/link';
import { notFound } from 'next/navigation';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { MEMORIA_BASE } from '@/modules/archive/lib/memoria-portas';
import {
  resolveArchiveItem,
  type ResolvedArchiveItem,
} from '@/modules/archive/lib/resolve-archive-item';
import { card, linkAcao, texto, vazio } from '../../../../etapa2-ui';
import { ItemDoAcervo } from '../../colecoes-ui';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Exposição · Memória da Loja · Portal do Irmão · Verdadeira Luz nº 06',
};

export default async function ExposicaoPage({ params }: { params: Promise<{ slug: string }> }) {
  const session = await requireSession();
  const { slug } = await params;
  const container = createServerContainer();
  const exposicao = await container.useCases.getArchiveExhibitionBySlug.execute(
    session.authContext,
    slug,
  );
  if (!exposicao) notFound();
  const partes = await Promise.all(
    exposicao.secoes.map(async (s) => ({
      ...s,
      itens: (
        await Promise.all(
          s.itemIds.map((id) =>
            resolveArchiveItem(id, session.authContext, container, session.role).catch(() => null),
          ),
        )
      ).filter((i): i is ResolvedArchiveItem => i !== null),
    })),
  );

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4 sm:gap-5">
      <section className="min-w-0 rounded-3xl bg-[#0b1f3a] p-5 text-white sm:p-8">
        <p className="m-0 text-sm text-[#cdd5e0]">
          <Link
            href={`${MEMORIA_BASE}/colecoes`}
            className="font-extrabold text-[#f3d98b] hover:underline"
          >
            Coleções e Exposições
          </Link>{' '}
          / Exposição
        </p>
        <p className="m-0 mt-3 text-xs font-extrabold uppercase tracking-wide text-[#f3d98b]">
          Exposição{exposicao.curadoPor ? ` · Curadoria de ${exposicao.curadoPor}` : ''}
        </p>
        <h1 className="font-display m-0 mt-2 text-3xl font-bold leading-tight sm:text-4xl">
          {exposicao.titulo}
        </h1>
        {exposicao.descricaoEditorial ? (
          <p className="m-0 mt-3 max-w-3xl text-[15px] leading-relaxed text-[#cdd5e0]">
            {exposicao.descricaoEditorial}
          </p>
        ) : null}
        {partes.length > 1 ? (
          <p className="m-0 mt-4 flex flex-wrap gap-2">
            {partes.map((p, i) => (
              <a
                key={p.id}
                href={`#parte-${p.id}`}
                className="inline-flex min-h-10 items-center rounded-full border border-[#d8c98f] px-4 text-sm font-extrabold text-[#f3d98b] hover:bg-white/10"
              >
                {i + 1}. {p.titulo}
              </a>
            ))}
          </p>
        ) : null}
      </section>

      {partes.length === 0 ? (
        <section className={card}>
          <p className={vazio}>Esta exposição ainda não tem partes publicadas.</p>
        </section>
      ) : (
        partes.map((p, i) => (
          <section key={p.id} id={`parte-${p.id}`} className={`${card} grid gap-3`}>
            <p className="m-0 text-xs font-extrabold uppercase tracking-wide text-[#8a6d12]">
              Parte {i + 1}
            </p>
            <h2 className="font-display m-0 text-2xl font-bold text-[#0b1f3a]">{p.titulo}</h2>
            {p.texto ? (
              <p className={`${texto} mt-0 max-w-3xl whitespace-pre-line`}>{p.texto}</p>
            ) : null}
            {p.itens.length ? (
              <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {p.itens.map((item) => (
                  <ItemDoAcervo key={item.compositeId} item={item} />
                ))}
              </div>
            ) : null}
          </section>
        ))
      )}
      <p className="m-0">
        <Link href={`${MEMORIA_BASE}/colecoes`} className={linkAcao}>
          Voltar às exposições
        </Link>
      </p>
    </div>
  );
}

import Link from '@/components/link';
import { notFound } from 'next/navigation';
import { hasPermission, isActiveActivity, mergeCategories, pageCompleteness } from '@vl6/domain';
import { requireSession } from '@/lib/auth/require-session';
import { resolverActor } from '@/lib/business/actor';
import { getBusinessSnapshot } from '@/lib/business/snapshot';
import { PageEditor } from '@/modules/business/components/page-editor';
import { card, titulo, texto, vazio } from '@/modules/business/components/ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Editar página · VL6 Business' };

export default async function EditarPaginaBusiness({
  params,
  searchParams,
}: {
  params: Promise<{ pageId: string }>;
  searchParams: Promise<{ nova?: string }>;
}) {
  const session = await requireSession();
  const ctx = session.authContext;
  const { pageId } = await params;
  const { nova } = await searchParams;
  const [snap, actor] = await Promise.all([
    getBusinessSnapshot(ctx.tenantId),
    resolverActor(session),
  ]);
  const page = snap.pages.find((p) => p.id === pageId);
  if (!page) notFound();
  const admin = hasPermission(ctx, 'member:manage');
  const podeEditar =
    admin ||
    page.criadaPorMemberId === actor?.memberId ||
    snap.activities.some(
      (a) => isActiveActivity(a) && a.pageId === page.id && a.memberId === actor?.memberId,
    );
  if (!podeEditar) {
    return <p className={vazio}>Só quem está vinculado a esta página pode editá-la.</p>;
  }
  const completude = pageCompleteness(page);
  const categorias = mergeCategories(
    snap.categories.filter((c) => c.deletedAt === null).map((c) => c.nome),
  );
  const { createdAt: _c, updatedAt: _u, deletedAt: _d, ...editavel } = page;

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      <Link
        href={`/business/${page.id}`}
        className="w-fit text-sm font-bold text-[#43536b] underline"
      >
        ← Ver a página
      </Link>
      <section className={card}>
        <h1 className={titulo}>Editar {page.nome}</h1>
        <p className={texto}>
          {nova ? 'Página criada. Agora monte a vitrine.' : 'Monte a vitrine da sua empresa.'}
        </p>
        <div className="mt-3 rounded-2xl border border-[#e3c878] bg-[#fffaf0] p-3">
          <div className="flex justify-between text-sm font-extrabold">
            <span>Complete sua página</span>
            <span>{completude.percent}%</span>
          </div>
          <div className="my-2 h-2 rounded bg-[#efe6cf]">
            <div className="h-2 rounded bg-[#c9a44c]" style={{ width: `${completude.percent}%` }} />
          </div>
          {completude.faltando.length > 0 && (
            <p className="text-xs text-[#5b6472]">
              Falta: {completude.faltando.join(', ')}. Seções vazias não aparecem para quem visita.
            </p>
          )}
        </div>
      </section>
      <PageEditor page={editavel} categorias={categorias} />
    </div>
  );
}

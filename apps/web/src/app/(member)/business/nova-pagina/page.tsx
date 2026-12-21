import Link from '@/components/link';
import { mergeCategories } from '@vl6/domain';
import { requireSession } from '@/lib/auth/require-session';
import { getBusinessSnapshot } from '@/lib/business/snapshot';
import { PageEditor } from '@/modules/business/components/page-editor';
import { card, texto, titulo } from '@/modules/business/components/ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Nova página · VL6 Business' };

export default async function NovaPaginaBusiness() {
  const session = await requireSession();
  const snap = await getBusinessSnapshot(session.authContext.tenantId);
  const categorias = mergeCategories(
    snap.categories.filter((c) => c.deletedAt === null).map((c) => c.nome),
  );
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      <Link
        href="/business/meu-espaco"
        className="w-fit text-sm font-bold text-[#43536b] underline"
      >
        ← Meu espaço
      </Link>
      <section className={card}>
        <h1 className={titulo}>Nova página</h1>
        <p className={texto}>
          Antes, procure em “Adicionar atividade” se a empresa já existe: assim os Irmãos ficam na
          mesma página.
        </p>
      </section>
      <PageEditor page={null} categorias={categorias} />
    </div>
  );
}

import Link from '@/components/link';
import { notFound } from 'next/navigation';
import { benefitHeadline, hasPermission, isLivePage } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { resolverActor } from '@/lib/business/actor';
import { getBusinessSnapshot } from '@/lib/business/snapshot';
import { BenefitActions } from '@/modules/business/components/benefit-actions';
import { LiveClock } from '@/modules/business/components/live-clock';
import { Iniciais } from '@/modules/business/components/pieces';
import { vazio } from '@/modules/business/components/ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Benefício VL6' };

/**
 * Tela de benefício (tela 4): só para Irmão logado e ativo, com relógio ao
 * vivo para o caixa conferir que não é print.
 */
export default async function BeneficioPage({ params }: { params: Promise<{ pageId: string }> }) {
  const session = await requireSession();
  const ctx = session.authContext;
  if (!hasPermission(ctx, 'memberDirectory:read')) notFound();
  const { pageId } = await params;
  const [snap, actor] = await Promise.all([
    getBusinessSnapshot(ctx.tenantId),
    resolverActor(session),
  ]);
  const page = snap.pages.find((p) => p.id === pageId);
  if (!page || !isLivePage(page)) notFound();
  const beneficio = benefitHeadline(page);
  if (!beneficio || !actor) return <p className={vazio}>Esta página não oferece benefício.</p>;
  const member = await createServerContainer().repositories.member.findById(actor.memberId);
  const ativo = member?.situacao === 'ativo';

  return (
    <div className="mx-auto grid w-full min-w-0 max-w-md gap-4">
      <Link
        href={`/business/${page.id}`}
        className="w-fit text-sm font-bold text-[#43536b] underline"
      >
        ← {page.nome}
      </Link>
      <section className="rounded-3xl border-4 border-[#c9a44c] bg-[#0b1f3a] p-6 text-center text-white">
        <p className="text-sm font-extrabold text-[#f3d98b]">Benefício VL6</p>
        <div className="mx-auto mt-4 w-fit rounded-full ring-4 ring-[#e3c878]">
          <Iniciais
            nome={member?.nomeCompleto ?? actor.nome}
            fotoUrl={member?.fotoUrl}
            tamanho={104}
          />
        </div>
        <p className="font-display mt-3 text-2xl font-bold">
          Ir. {member?.nomeCompleto ?? actor.nome}
        </p>
        <p className="text-sm text-[#d9e0ec]">
          {ativo ? 'Irmão ativo' : 'Situação a confirmar'} · Verdadeira Luz nº 06
        </p>
        <div className="my-5 rounded-2xl bg-white/10 p-4">
          <p className="text-sm text-[#d9e0ec]">Benefício nesta empresa</p>
          <p className="font-display text-3xl font-bold text-[#f3d98b]">{beneficio}</p>
          <p className="text-sm">{page.nome}</p>
          {page.beneficio?.texto && (
            <p className="mt-1 text-xs text-[#d9e0ec]">{page.beneficio.texto}</p>
          )}
        </div>
        <LiveClock />
        <p className="mt-3 text-xs text-[#d9e0ec]">O relógio corre ao vivo. Print não vale.</p>
      </section>
      <BenefitActions pageId={page.id} />
    </div>
  );
}

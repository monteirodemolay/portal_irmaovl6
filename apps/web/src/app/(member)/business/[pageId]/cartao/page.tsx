import Link from '@/components/link';
import { notFound } from 'next/navigation';
import {
  BUSINESS_PAGE_KIND_LABELS,
  hasPermission,
  isActiveActivity,
  isLivePage,
  isPublicKind,
} from '@vl6/domain';
import { requireSession } from '@/lib/auth/require-session';
import { resolverActor } from '@/lib/business/actor';
import { getBusinessSnapshot } from '@/lib/business/snapshot';
import { ShareCard } from '@/modules/business/components/benefit-actions';
import { LogoPagina } from '@/modules/business/components/pieces';
import { vazio } from '@/modules/business/components/ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Cartão para compartilhar · VL6 Business' };

/**
 * Cartão para compartilhar com clientes por WhatsApp. Não cita a Loja nem
 * os Irmãos. Só quem está vinculado à empresa gera o cartão.
 */
export default async function CartaoPage({ params }: { params: Promise<{ pageId: string }> }) {
  const session = await requireSession();
  const ctx = session.authContext;
  if (!hasPermission(ctx, 'memberDirectory:read')) notFound();
  const { pageId } = await params;
  const [snap, actor] = await Promise.all([
    getBusinessSnapshot(ctx.tenantId),
    resolverActor(session),
  ]);
  const page = snap.pages.find((p) => p.id === pageId);
  if (!page || !isLivePage(page) || isPublicKind(page.tipo)) notFound();
  const vinculado =
    hasPermission(ctx, 'member:manage') ||
    page.criadaPorMemberId === actor?.memberId ||
    snap.activities.some(
      (a) => isActiveActivity(a) && a.pageId === page.id && a.memberId === actor?.memberId,
    );
  if (!vinculado) return <p className={vazio}>Só o Irmão vinculado à empresa gera o cartão.</p>;
  const linhas = [
    page.nome,
    page.linhaFornecimento,
    [page.telefone, page.whatsapp ? `WhatsApp ${page.whatsapp}` : null].filter(Boolean).join(' · '),
    [page.endereco, page.cidade && page.uf ? `${page.cidade}/${page.uf}` : page.cidade]
      .filter(Boolean)
      .join(', '),
    page.site?.replace(/^https?:\/\//, ''),
    page.instagram,
  ].filter((l): l is string => Boolean(l));

  return (
    <div className="mx-auto grid w-full min-w-0 max-w-md gap-4">
      <Link
        href={`/business/${page.id}`}
        className="w-fit text-sm font-bold text-[#43536b] underline print:hidden"
      >
        ← {page.nome}
      </Link>
      <div className="flex aspect-[1.75/1] flex-col justify-between rounded-3xl bg-white p-5 shadow-[0_12px_40px_rgba(11,31,58,0.18)]">
        <div className="flex items-center gap-3">
          <LogoPagina page={page} tamanho={56} />
          <div className="min-w-0">
            <p className="font-display break-words text-xl font-bold leading-tight text-[#0b1f3a]">
              {page.nome}
            </p>
            <p className="text-xs text-[#5b6472]">
              {page.categoria ?? BUSINESS_PAGE_KIND_LABELS[page.tipo]}
            </p>
          </div>
        </div>
        <div className="text-[13px] leading-snug text-[#1b2340]">
          {linhas.slice(2).map((l) => (
            <p key={l} className="break-words">
              {l}
            </p>
          ))}
        </div>
      </div>
      <div className="print:hidden">
        <ShareCard titulo={page.nome} texto={linhas.join('\n')} />
        <p className="mt-2 text-xs text-[#5b6472]">O cartão não cita a Loja nem os Irmãos.</p>
      </div>
    </div>
  );
}

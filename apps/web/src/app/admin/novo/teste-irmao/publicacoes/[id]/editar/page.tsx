import { notFound } from 'next/navigation';
import { canModeratePublications, resolvePublicationViewer } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { PublicationForm } from '@/modules/member-publication/components/publication-form';
import {
  opcoesDoFormulario,
  valoresDoFormulario,
} from '@/modules/member-publication/lib/opcoes-do-formulario';
import { card, safe, selo, titulo } from '../../../etapa2-ui';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Editar publicação · Portal do Irmão · Verdadeira Luz nº 06' };

export default async function EditarPublicacaoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireSession();
  const ctx = session.authContext;
  const { id } = await params;
  const container = createServerContainer();
  const [pub, viewer] = await Promise.all([
    safe(() => container.repositories.memberPublication.findById(id)),
    resolvePublicationViewer({ memberRepository: container.repositories.member }, ctx),
  ]);
  if (!pub || pub.tenantId !== ctx.tenantId || pub.deletedAt) notFound();
  const moderador = canModeratePublications(ctx);
  if (!moderador && viewer.memberId !== pub.autorMemberId) notFound();
  const [opcoes, autor] = await Promise.all([
    opcoesDoFormulario(container, ctx.tenantId),
    safe(() => container.repositories.member.findById(pub.autorMemberId)),
  ]);
  const deOutro = viewer.memberId !== pub.autorMemberId;

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      <section className={card}>
        <span className={selo}>Publicações</span>
        <h1 className={`${titulo} mt-3`}>Editar publicação</h1>
      </section>
      <section className={card}>
        <PublicationForm
          inicial={valoresDoFormulario(pub)}
          irmaos={opcoes.irmaos}
          eventos={opcoes.eventos}
          autorNome={deOutro ? (autor?.nomeCompleto ?? null) : null}
          motivoDevolucao={pub.site.status === 'devolvido' ? pub.site.motivo : null}
        />
      </section>
    </div>
  );
}

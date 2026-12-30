import { notFound, redirect } from 'next/navigation';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { PERFIL_IRMAO_PATH } from '@/lib/membership/portal-paths';
import { lerParte } from '@/lib/membership/partes-do-perfil';
import { MemberEditPanel } from '@/modules/membership/components/member-edit-panel';

/**
 * Tela única (Luís, 30/12/2026: "Edição deve ter tela única de edição"): o
 * cadastro do Irmão se edita no próprio Perfil, pela canetinha. Este endereço
 * continua valendo para a lista, avisos e links antigos, e leva para lá. Só
 * cadastro sem perfil (ex.: conta de teste) abre a página de reserva.
 */
export default async function EditMemberPage({
  params,
  searchParams,
}: {
  params: Promise<{ memberId: string }>;
  searchParams: Promise<{ editar?: string }>;
}) {
  const session = await requireSession();
  const podeEditar = hasPermission(session.authContext, 'member:update');
  if (!podeEditar && !hasPermission(session.authContext, 'member:export')) notFound();
  const { memberId } = await params;
  const parte = lerParte((await searchParams).editar);
  const container = createServerContainer();
  const [member, perfil] = await Promise.all([
    container.repositories.member.findById(memberId),
    container.useCases.getPublicMemberProfile
      .execute(session.authContext, memberId)
      .catch(() => null),
  ]);
  if (!member || member.tenantId !== session.authContext.tenantId) notFound();
  if (perfil?.ok && perfil.value) {
    redirect(`${PERFIL_IRMAO_PATH}/${memberId}${parte ? `?editar=${parte}` : ''}`);
  }
  return <MemberEditPanel session={session} container={container} member={member} />;
}

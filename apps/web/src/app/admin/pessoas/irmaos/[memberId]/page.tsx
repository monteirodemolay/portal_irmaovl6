import { notFound, redirect } from 'next/navigation';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { PERFIL_IRMAO_PATH } from '@/lib/membership/portal-paths';
import { lerParte } from '@/lib/membership/partes-do-perfil';

/**
 * Tela única (Luís, 30/12/2026: "Edição deve ter tela única de edição"): o
 * cadastro do Irmão se edita no próprio Perfil, pela canetinha. Este endereço
 * continua valendo para avisos e links antigos, e leva para lá.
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
  const member = await createServerContainer().repositories.member.findById(memberId);
  if (!member || member.tenantId !== session.authContext.tenantId || member.deletedAt) notFound();
  redirect(`${PERFIL_IRMAO_PATH}/${memberId}${parte ? `?editar=${parte}` : ''}`);
}

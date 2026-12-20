import { MemberEditPanel } from '@/modules/membership/components/member-edit-panel';

/**
 * Link direto e botão "Abrir a ficha": a mesma ficha única do painel
 * lateral da lista (decisão de Luís, 20/12/2026).
 */
export default async function EditMemberPage({
  params,
}: {
  params: Promise<{ memberId: string }>;
}) {
  const { memberId } = await params;
  return <MemberEditPanel memberId={memberId} />;
}

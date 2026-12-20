import { redirect } from 'next/navigation';
import { PERFIL_IRMAO_PATH } from '@/lib/membership/portal-paths';

/**
 * Perfil antigo (/irmaos/[memberId]). Desde a ficha única (20/12/2026) o
 * perfil do Portal novo é o único, com o bloco "Dados do cadastro" para
 * Venerável, Secretário, Tesoureiro e Administração.
 */
export default async function PerfilAntigoPage({
  params,
}: {
  params: Promise<{ memberId: string }>;
}) {
  const { memberId } = await params;
  redirect(`${PERFIL_IRMAO_PATH}/${encodeURIComponent(memberId)}`);
}

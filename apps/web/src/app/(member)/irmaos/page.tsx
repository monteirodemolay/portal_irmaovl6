import { redirect } from 'next/navigation';
import { COMUNIDADE_PATH, PORTAL_IRMAO_BASE } from '@/lib/membership/portal-paths';

/**
 * Diretório antigo (/irmaos). Desde a ficha única (decisão de Luís,
 * 20/12/2026) a Comunidade do Portal novo é o único diretório; os
 * negócios dos Irmãos ficam no VL6 Business do Portal novo.
 */
export default async function DiretorioAntigoPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  if (params.tipo === 'negocios') redirect(`${PORTAL_IRMAO_BASE}/negocios`);
  redirect(COMUNIDADE_PATH);
}

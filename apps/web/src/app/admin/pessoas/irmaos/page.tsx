import { redirect } from 'next/navigation';
import { getBoardPositionLabel } from '@vl6/shared';
import { requirePagePermission } from '@/lib/auth/require-permission';
import { comunidadeComFiltrosAntigos } from '@/lib/membership/comunidade-gestao';
import { COMUNIDADE_PATH } from '@/lib/membership/portal-paths';

/**
 * A lista "Cadastro de Irmãos" acabou (Luís, 31/12/2026): a lista é uma só, a
 * Comunidade, onde a Gestão ganha os filtros e botões do cadastro. Este
 * endereço continua valendo e leva os filtros junto.
 */
export default async function ListaDeIrmaosPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePagePermission('member:read');
  redirect(
    comunidadeComFiltrosAntigos(COMUNIDADE_PATH, await searchParams, (cargo) =>
      getBoardPositionLabel(cargo),
    ),
  );
}

import { normalizeNameForSearch } from '@vl6/shared';
import type { Member } from '../../membership/entities/member.entity';
import type { MemberCentralProfile } from '../entities/member-central-profile.entity';

/** Marca, em `Member.dadosUnificados`, de que a empresa já vale só por "Onde trabalhou". */
export const DADO_EMPRESA = 'empresa';

type IrmaoComEmpresa = Pick<Member, 'empresa' | 'dadosUnificados'>;
type PerfilComTrabalho = Pick<MemberCentralProfile, 'historicoProfissional'>;

/** Os dois lados: a mesma empresa em "Onde trabalhou" ou, sem ela, onde ele trabalha hoje. */
export function ladosDaEmpresa(
  member: IrmaoComEmpresa,
  profile: PerfilComTrabalho | null | undefined,
): { atual: string | null; antigo: string | null; igual: boolean } {
  const antigo = member.empresa?.trim() || null;
  const trabalhos = profile?.historicoProfissional ?? [];
  const mesma = antigo
    ? trabalhos.find((t) => normalizeNameForSearch(t.empresa) === normalizeNameForSearch(antigo))
    : undefined;
  const hoje = trabalhos.filter((t) => t.atual).map((t) => t.empresa);
  return { atual: mesma?.empresa ?? (hoje.join(', ') || null), antigo, igual: Boolean(mesma) };
}

/**
 * Empresa onde o Irmão trabalha hoje, por "Onde trabalhou". O campo solto do
 * cadastro só serve de reserva enquanto não foi unificado (documento 41).
 */
export function empresaAtual(
  member: IrmaoComEmpresa,
  profile: PerfilComTrabalho | null | undefined,
): string | null {
  const hoje = profile?.historicoProfissional?.find((t) => t.atual)?.empresa;
  if (member.dadosUnificados?.includes(DADO_EMPRESA)) return hoje ?? null;
  return member.empresa?.trim() || hoje || null;
}

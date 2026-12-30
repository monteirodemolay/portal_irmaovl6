import 'server-only';
import { hasPermission, type AuthContext, type BusinessResume } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { unirCurriculo, type DadosDoCurriculo } from '@/lib/membership/curriculo-unico';

export interface CurriculoCompleto extends DadosDoCurriculo {
  lattes: string | null;
}

/**
 * Currículo do Irmão com os dados do perfil (cadastro único, 30/12/2026).
 * O dono vê tudo. Os demais veem os dados do perfil quando o dono escolheu
 * mostrar no currículo; sem escolha registrada, vale a Privacidade do perfil.
 * O que ainda está só no currículo continua aparecendo como antes.
 */
export async function carregarCurriculoCompleto({
  authContext,
  memberId,
  resume,
  proprio,
}: {
  authContext: AuthContext;
  memberId: string;
  resume: BusinessResume | null;
  proprio: boolean;
}): Promise<CurriculoCompleto> {
  if (!proprio && resume?.usaDadosDoPerfil === false)
    return { ...unirCurriculo(null, null), lattes: null };
  const container = createServerContainer();
  const lattesAntigo = resume?.lattesUrl ?? null;
  if (proprio || resume?.usaDadosDoPerfil) {
    const central = await container.repositories.memberCentralProfile.findByMemberId(
      authContext.tenantId,
      memberId,
    );
    return {
      ...unirCurriculo(central, resume),
      lattes: central?.externalLinks.lattes || lattesAntigo,
    };
  }
  const resultado = hasPermission(authContext, 'memberDirectory:read')
    ? await container.useCases.getPublicMemberProfile.execute(authContext, memberId)
    : null;
  const perfil = resultado?.ok ? resultado.value : null;
  return {
    ...unirCurriculo(
      {
        resumoProfissional: perfil?.profissional?.resumoProfissional ?? null,
        historicoProfissional: perfil?.profissional?.historicoProfissional ?? [],
        formacaoAcademica: perfil?.formacaoAcademica ?? [],
        certificados: perfil?.certificados ?? [],
        competencias: perfil?.competencias ?? [],
      },
      resume,
    ),
    lattes: perfil?.redes?.lattes || lattesAntigo,
  };
}

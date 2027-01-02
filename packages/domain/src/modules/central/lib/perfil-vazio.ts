import type { AuthContext } from '../../../shared/auth-context';
import type { IClock, IIdGenerator } from '../../../shared/ports';
import type { Member } from '../../membership/entities/member.entity';
import type { MemberCentralProfile } from '../entities/member-central-profile.entity';

/** Perfil em branco, para o Irmão que ainda não tem um e vai receber um dado. */
export function perfilVazio(
  ctx: AuthContext,
  member: Member,
  deps: { clock: IClock; idGenerator: IIdGenerator },
): MemberCentralProfile {
    const now = deps.clock.now();
    return {
      id: deps.idGenerator.next(),
      tenantId: ctx.tenantId,
      memberId: member.id,
      apresentacao: null,
      interesses: null,
      cidadeExibicao: null,
      areaAtuacao: null,
      areaAtuacaoOutra: null,
      especializacao: null,
      especializacaoOutra: null,
      formacao: null,
      resumoProfissional: null,
      negocios: [],
      historicoProfissional: [],
      formacaoAcademica: [],
      competencias: [],
      servicos: [],
      afiliacoes: [],
      lojasVisitadas: null,
      interessesMaconicos: null,
      externalLinks: {
        whatsapp: null,
        instagram: null,
        facebook: null,
        linkedin: null,
        lattes: null,
        site: null,
      },
      createdAt: now,
      updatedAt: now,
      createdBy: ctx.uid,
      updatedBy: ctx.uid,
      deletedAt: null,
      status: 'active',
      ativo: true,
    };
  }

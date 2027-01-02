import type { AuthContext } from '../../../shared/auth-context';
import { requirePermission } from '../../../shared/auth-context';
import type { IClock, IIdGenerator } from '../../../shared/ports';
import { err, NotFoundError, ok, type Result } from '../../../shared/result';
import type { IMemberRepository } from '../../membership/repositories/member.repository';
import { perfilVazio } from '../lib/perfil-vazio';
import { DADO_EMPRESA, ladosDaEmpresa } from '../lib/trabalho-do-irmao';
import type { IMemberCentralProfileRepository } from '../repositories/member-central-profile.repository';

export interface UnificarTrabalhoDoIrmaoDeps {
  memberRepository: IMemberRepository;
  memberCentralProfileRepository: IMemberCentralProfileRepository;
  clock: IClock;
  idGenerator: IIdGenerator;
}

/**
 * Passa a empresa do campo solto do cadastro para "Onde trabalhou" (documento
 * 41). O campo antigo fica guardado. Se ele já informa outra empresa atual, a
 * Administração escolhe: manter só a do perfil (`atual`) ou acrescentar a do
 * cadastro (`antigo`).
 */
export class UnificarTrabalhoDoIrmaoUseCase {
  constructor(private readonly deps: UnificarTrabalhoDoIrmaoDeps) {}

  async execute(
    ctx: AuthContext,
    input: { memberId: string; escolha?: 'atual' | 'antigo' },
  ): Promise<Result<'unido' | 'decidir' | 'nada'>> {
    requirePermission(ctx, 'member:update');
    requirePermission(ctx, 'memberCentral:manage');

    const { memberRepository, memberCentralProfileRepository: perfis, clock } = this.deps;
    const member = await memberRepository.findById(input.memberId);
    if (!member || member.tenantId !== ctx.tenantId || member.deletedAt) {
      return err(new NotFoundError('Member', input.memberId));
    }
    if (member.dadosUnificados?.includes(DADO_EMPRESA)) return ok('nada');
    const profile = await perfis.findByMemberId(ctx.tenantId, member.id);
    const { atual, antigo, igual } = ladosDaEmpresa(member, profile);
    if (!antigo) return ok('nada');
    if (atual && !igual && !input.escolha) return ok('decidir');

    const carimbo = { updatedAt: clock.now(), updatedBy: ctx.uid };
    if (!igual && (!atual || input.escolha === 'antigo')) {
      const base = profile ?? perfilVazio(ctx, member, this.deps);
      const novo = {
        ...base,
        historicoProfissional: [
          ...(base.historicoProfissional ?? []),
          {
            id: this.deps.idGenerator.next(),
            empresa: antigo.slice(0, 160),
            cargo: null,
            dataInicio: null,
            dataFim: null,
            // De quem se aposentou ou partiu, foi a última empresa, não a atual.
            atual: member.situacaoProfissional !== 'aposentado' && member.situacao !== 'falecido',
            descricao: null,
          },
        ],
        ...carimbo,
      };
      if (profile) await perfis.update(novo);
      else await perfis.create(novo);
    }
    await memberRepository.update({
      ...member,
      dadosUnificados: [...(member.dadosUnificados ?? []), DADO_EMPRESA],
      ...carimbo,
    });
    return ok('unido');
  }
}

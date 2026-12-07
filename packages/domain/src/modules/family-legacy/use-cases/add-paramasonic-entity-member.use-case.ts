import {
  PARAMASONIC_KINSHIPS_BY_KIND,
  type ParamasonicEntityMemberCategory,
  type ParamasonicEntityMemberSituation,
  type ParamasonicKinship,
} from '@vl6/shared';
import type { AuthContext } from '../../../shared/auth-context';
import { requirePermission } from '../../../shared/auth-context';
import type { IClock, IIdGenerator } from '../../../shared/ports';
import { err, NotFoundError, ValidationError, ok, type Result } from '../../../shared/result';
import type { ParamasonicEntityMember } from '../entities/paramasonic-entity-member.entity';
import type { IParamasonicEntityMemberRepository } from '../repositories/paramasonic-entity-member.repository';
import type { IParamasonicEntityRepository } from '../repositories/paramasonic-entity.repository';
import type { IMemberRepository } from '../../membership/repositories/member.repository';

export interface AddParamasonicEntityMemberInput {
  entityId: string;
  /** Preencha ou `memberId` (Irmão cadastrado) ou `nomeCompleto` (integrante do corpo próprio) — nunca os dois. */
  memberId: string | null;
  nomeCompleto: string | null;
  contato: string | null;
  cargo: string | null;
  categoria?: ParamasonicEntityMemberCategory | null;
  situacao: ParamasonicEntityMemberSituation;
  dataIngresso: Date | null;
  /** Irmão que vincula a pessoa à entidade (só no corpo próprio). */
  irmaoVinculadoId?: string | null;
  parentesco?: ParamasonicKinship | null;
  anoNascimento?: number | null;
  nucleo?: string | null;
}

export interface AddParamasonicEntityMemberDeps {
  paramasonicEntityMemberRepository: IParamasonicEntityMemberRepository;
  paramasonicEntityRepository: IParamasonicEntityRepository;
  memberRepository: IMemberRepository;
  clock: IClock;
  idGenerator: IIdGenerator;
}

/**
 * Adiciona um integrante a uma entidade paramaçônica — um Irmão cadastrado
 * que já ocupou/ocupa cargo nela (`memberId`) ou alguém do corpo próprio da
 * entidade (`nomeCompleto`), ver `ParamasonicEntityMember`.
 */
export class AddParamasonicEntityMemberUseCase {
  constructor(private readonly deps: AddParamasonicEntityMemberDeps) {}

  async execute(
    ctx: AuthContext,
    input: AddParamasonicEntityMemberInput,
  ): Promise<Result<ParamasonicEntityMember>> {
    requirePermission(ctx, 'paramasonicEntity:manage');

    const entity = await this.deps.paramasonicEntityRepository.findById(input.entityId);
    if (!entity || entity.tenantId !== ctx.tenantId || entity.deletedAt) {
      return err(new NotFoundError('ParamasonicEntity', input.entityId));
    }

    if (!input.memberId && !input.nomeCompleto?.trim()) {
      return err(new ValidationError('Informe o Irmão cadastrado ou o nome do integrante.'));
    }
    if (input.memberId && input.nomeCompleto?.trim()) {
      return err(
        new ValidationError(
          'Escolha um Irmão cadastrado OU um integrante do corpo próprio, nunca os dois.',
        ),
      );
    }
    if (input.memberId) {
      const member = await this.deps.memberRepository.findById(input.memberId);
      if (!member || member.tenantId !== ctx.tenantId || member.deletedAt) {
        return err(new NotFoundError('Member', input.memberId));
      }
    }

    const irmaoVinculadoId = input.irmaoVinculadoId ?? null;
    const parentesco = input.parentesco ?? null;
    if (input.memberId && (irmaoVinculadoId || parentesco)) {
      return err(
        new ValidationError('O vínculo de parentesco vale só para integrante do corpo próprio.'),
      );
    }
    if (irmaoVinculadoId) {
      const irmao = await this.deps.memberRepository.findById(irmaoVinculadoId);
      if (!irmao || irmao.tenantId !== ctx.tenantId || irmao.deletedAt) {
        return err(new NotFoundError('Member', irmaoVinculadoId));
      }
    }
    if (parentesco) {
      const allowed = PARAMASONIC_KINSHIPS_BY_KIND[entity.kind];
      if (!allowed?.includes(parentesco)) {
        return err(new ValidationError('Este parentesco não é aceito por esta entidade.'));
      }
      if (parentesco !== 'indicado_sem_parentesco' && !irmaoVinculadoId) {
        return err(new ValidationError('Escolha o Irmão ao qual a pessoa está vinculada.'));
      }
    }
    const anoNascimento = input.anoNascimento ?? null;
    if (anoNascimento !== null && (!Number.isInteger(anoNascimento) || anoNascimento < 1900)) {
      return err(new ValidationError('Ano de nascimento inválido.'));
    }

    const now = this.deps.clock.now();
    const member: ParamasonicEntityMember = {
      id: this.deps.idGenerator.next(),
      tenantId: ctx.tenantId,
      entityId: input.entityId,
      memberId: input.memberId,
      nomeCompleto: input.memberId ? null : input.nomeCompleto!.trim(),
      contato: input.memberId ? null : input.contato,
      cargo: input.cargo?.trim() || null,
      categoria: input.categoria ?? null,
      situacao: input.situacao,
      dataIngresso: input.dataIngresso,
      conjugeDeMemberId: null,
      irmaoVinculadoId,
      parentesco,
      anoNascimento,
      nucleo: input.nucleo?.trim() || null,
      createdAt: now,
      updatedAt: now,
      createdBy: ctx.uid,
      updatedBy: ctx.uid,
      deletedAt: null,
      status: 'active',
      ativo: true,
    };

    await this.deps.paramasonicEntityMemberRepository.create(member);
    return ok(member);
  }
}

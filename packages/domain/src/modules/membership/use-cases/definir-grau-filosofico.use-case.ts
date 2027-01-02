import type { AuthContext } from '../../../shared/auth-context';
import { hasPermission, requirePermission } from '../../../shared/auth-context';
import type { IClock, IIdGenerator } from '../../../shared/ports';
import { err, NotFoundError, ok, type Result, ValidationError } from '../../../shared/result';
import type { Member } from '../entities/member.entity';
import type { IMemberRepository } from '../repositories/member.repository';
import type { PhilosophicalJourney } from '../../honors/entities/philosophical-journey.entity';
import {
  DADO_GRAU_FILOSOFICO,
  grauDaSecretaria,
  grauInformadoPeloIrmao,
  numeroDoGrau,
  RITO_DO_GRAU_INFORMADO,
} from '../../honors/lib/grau-filosofico-do-irmao';
import type { IPhilosophicalJourneyRepository } from '../../honors/repositories/philosophical-journey.repository';

export interface GrauFilosoficoDeps {
  memberRepository: IMemberRepository;
  philosophicalJourneyRepository: IPhilosophicalJourneyRepository;
  clock: IClock;
  idGenerator: IIdGenerator;
}

function jornadaDoGrau(
  ctx: AuthContext,
  deps: GrauFilosoficoDeps,
  dados: Pick<PhilosophicalJourney, 'memberId' | 'visivel' | 'informadoPeloIrmao'> & {
    grau: number;
  },
): PhilosophicalJourney {
  const now = deps.clock.now();
  return {
    id: deps.idGenerator.next(),
    tenantId: ctx.tenantId,
    memberId: dados.memberId,
    rito: RITO_DO_GRAU_INFORMADO,
    corpoMaconico: null,
    grau: String(dados.grau),
    instituicao: null,
    data: null,
    funcoesExercidas: null,
    visivel: dados.visivel,
    informadoPeloIrmao: dados.informadoPeloIrmao,
    createdAt: now,
    updatedAt: now,
    createdBy: ctx.uid,
    updatedBy: ctx.uid,
    deletedAt: null,
    status: 'active',
    ativo: true,
  };
}

async function marcarUnificado(ctx: AuthContext, deps: GrauFilosoficoDeps, member: Member) {
  if (member.dadosUnificados?.includes(DADO_GRAU_FILOSOFICO)) return;
  await deps.memberRepository.update({
    ...member,
    dadosUnificados: [...(member.dadosUnificados ?? []), DADO_GRAU_FILOSOFICO],
    updatedAt: deps.clock.now(),
    updatedBy: ctx.uid,
  });
}

/** O Irmão informa, troca ou retira o próprio grau filosófico, e escolhe se ele aparece. */
export class DefinirGrauInformadoUseCase {
  constructor(private readonly deps: GrauFilosoficoDeps) {}

  async execute(
    ctx: AuthContext,
    input: { memberId: string; grau: number | null; mostrar: boolean },
  ): Promise<Result<void>> {
    const { memberRepository, philosophicalJourneyRepository: repo, clock } = this.deps;
    const member = await memberRepository.findById(input.memberId);
    if (!member || member.tenantId !== ctx.tenantId || member.deletedAt) {
      return err(new NotFoundError('Member', input.memberId));
    }
    if (member.userId !== ctx.uid && !hasPermission(ctx, 'honor:manage')) {
      return err(new NotFoundError('Member', input.memberId));
    }
    if (member.grau !== 'mestre') {
      return err(new ValidationError('Grau filosófico é liberado somente para Mestre Maçom.'));
    }
    if (input.grau !== null && numeroDoGrau(String(input.grau)) !== input.grau) {
      return err(new ValidationError('Grau filosófico inválido.'));
    }

    const atual = (await repo.listByMemberId(ctx.tenantId, member.id)).find(
      (j) => j.informadoPeloIrmao,
    );
    const mostrar = input.grau !== null && input.mostrar;
    if (atual && input.grau === null) {
      await repo.softDelete(atual.id, clock.now(), ctx.uid);
    } else if (atual) {
      if (numeroDoGrau(atual.grau) !== input.grau || atual.visivel !== mostrar) {
        await repo.update({
          ...atual,
          grau: String(input.grau),
          visivel: mostrar,
          updatedAt: clock.now(),
          updatedBy: ctx.uid,
        });
      }
    } else if (input.grau !== null) {
      await repo.create(
        jornadaDoGrau(ctx, this.deps, {
          memberId: member.id,
          grau: input.grau,
          visivel: mostrar,
          informadoPeloIrmao: true,
        }),
      );
    }
    await marcarUnificado(ctx, this.deps, member);
    return ok(undefined);
  }
}

/**
 * Passa o grau do campo antigo do cadastro para as jornadas (documento 41). O
 * campo antigo fica guardado. Quando discorda da Secretaria, só muda com a
 * escolha da Administração.
 */
export class UnificarGrauFilosoficoUseCase {
  constructor(private readonly deps: GrauFilosoficoDeps) {}

  async execute(
    ctx: AuthContext,
    input: { memberId: string; escolha?: 'atual' | 'antigo' },
  ): Promise<Result<'unido' | 'decidir' | 'nada'>> {
    requirePermission(ctx, 'member:update');
    requirePermission(ctx, 'honor:manage');

    const { memberRepository, philosophicalJourneyRepository: repo, clock } = this.deps;
    const member = await memberRepository.findById(input.memberId);
    if (!member || member.tenantId !== ctx.tenantId || member.deletedAt) {
      return err(new NotFoundError('Member', input.memberId));
    }
    if (member.dadosUnificados?.includes(DADO_GRAU_FILOSOFICO)) return ok('nada');
    const informado = grauInformadoPeloIrmao(member);
    if (!informado.grau) return ok('nada');

    const jornadas = await repo.listByMemberId(ctx.tenantId, member.id);
    const secretaria = grauDaSecretaria(jornadas);
    const mostrar = member.grau === 'mestre' && informado.mostrar;
    if (secretaria !== null && secretaria !== informado.grau && !input.escolha) {
      return ok('decidir');
    }

    const carimbo = { updatedAt: clock.now(), updatedBy: ctx.uid };
    const doMaior = jornadas.filter(
      (j) => !j.informadoPeloIrmao && numeroDoGrau(j.grau) === secretaria,
    );
    if (secretaria === null) {
      await repo.create(
        jornadaDoGrau(ctx, this.deps, {
          memberId: member.id,
          grau: informado.grau,
          visivel: mostrar,
          informadoPeloIrmao: true,
        }),
      );
    } else if (secretaria === informado.grau || input.escolha === 'atual') {
      // O Irmão já mostrava o grau: a jornada que passa a valer também aparece.
      if (mostrar && !doMaior.some((j) => j.visivel)) {
        await repo.update({ ...doMaior[0]!, visivel: true, ...carimbo });
      }
    } else if (informado.grau > secretaria) {
      await repo.create(
        jornadaDoGrau(ctx, this.deps, {
          memberId: member.id,
          grau: informado.grau,
          visivel: mostrar || doMaior.some((j) => j.visivel),
          informadoPeloIrmao: false,
        }),
      );
    } else {
      // O lançamento estava acima do certo: corrige, e a Auditoria guarda o valor trocado.
      const acima = jornadas.filter(
        (j) => !j.informadoPeloIrmao && (numeroDoGrau(j.grau) ?? 0) > informado.grau!,
      );
      for (const jornada of acima) {
        await repo.update({
          ...jornada,
          grau: String(informado.grau),
          visivel: jornada.visivel || mostrar,
          ...carimbo,
        });
      }
    }
    await marcarUnificado(ctx, this.deps, member);
    return ok('unido');
  }
}

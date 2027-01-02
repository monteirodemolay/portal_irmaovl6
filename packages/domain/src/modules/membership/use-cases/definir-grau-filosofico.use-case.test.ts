import { describe, expect, it } from 'vitest';
import type { AuthContext } from '../../../shared/auth-context';
import {
  FixedClock,
  InMemoryMemberRepository,
  InMemoryPhilosophicalJourneyRepository,
  SequentialIdGenerator,
} from '../../../test/fakes';
import type { Member } from '../entities/member.entity';
import type { PhilosophicalJourney } from '../../honors/entities/philosophical-journey.entity';
import {
  grauFilosoficoDasJornadas,
  grauInformadoPeloIrmao,
} from '../../honors/lib/grau-filosofico-do-irmao';
import { DefinirGrauInformadoUseCase } from './definir-grau-filosofico.use-case';

const irmao: AuthContext = { uid: 'u1', tenantId: 't1', roleId: 'r2', permissions: [] };

async function cenario(membro: object, secretaria: { grau: string; visivel: boolean }[] = []) {
  const memberRepository = new InMemoryMemberRepository();
  const philosophicalJourneyRepository = new InMemoryPhilosophicalJourneyRepository();
  await memberRepository.create({
    id: 'm1',
    tenantId: 't1',
    userId: 'u1',
    grau: 'mestre',
    deletedAt: null,
    ...membro,
  } as unknown as Member);
  for (const [i, j] of secretaria.entries()) {
    await philosophicalJourneyRepository.create({
      ...j,
      id: `j${i}`,
      tenantId: 't1',
      memberId: 'm1',
      deletedAt: null,
    } as unknown as PhilosophicalJourney);
  }
  const deps = {
    memberRepository,
    philosophicalJourneyRepository,
    clock: new FixedClock(new Date('2027-01-02T00:00:00Z')),
    idGenerator: new SequentialIdGenerator(),
  };
  return {
    definir: (grau: number | null, mostrar: boolean, ctx = irmao) =>
      new DefinirGrauInformadoUseCase(deps).execute(ctx, { memberId: 'm1', grau, mostrar }),
    jornadas: () => philosophicalJourneyRepository.listByMemberId('t1', 'm1'),
    membro: async () => (await memberRepository.findById('m1'))!,
  };
}

describe('grau filosófico em um só registro', () => {
  it('o lançamento da Secretaria vale mais que o informado', () => {
    expect(
      grauFilosoficoDasJornadas([
        { grau: '33', visivel: true, informadoPeloIrmao: true },
        { grau: '18', visivel: true },
      ]),
    ).toBe(18);
  });

  it('o Irmão informa, troca e retira o próprio grau, e o campo antigo não volta', async () => {
    const c = await cenario({ grauFilosofico: 4, mostrarGrauFilosofico: true });
    await c.definir(9, true);
    await c.definir(14, false);
    expect(await c.jornadas()).toMatchObject([{ grau: '14', visivel: false }]);
    await c.definir(null, true);
    expect(grauInformadoPeloIrmao(await c.membro(), await c.jornadas()).grau).toBeNull();
    expect((await c.definir(9, true, { ...irmao, uid: 'outro' })).ok).toBe(false);
    expect((await c.definir(3, true)).ok).toBe(false);
  });
});

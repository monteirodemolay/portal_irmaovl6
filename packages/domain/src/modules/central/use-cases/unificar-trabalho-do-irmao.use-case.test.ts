import { describe, expect, it } from 'vitest';
import type { AuthContext } from '../../../shared/auth-context';
import {
  FixedClock,
  InMemoryMemberCentralProfileRepository,
  InMemoryMemberRepository,
  SequentialIdGenerator,
} from '../../../test/fakes';
import type { Member } from '../../membership/entities/member.entity';
import type { MemberCentralProfile } from '../entities/member-central-profile.entity';
import { empresaAtual } from '../lib/trabalho-do-irmao';
import { UnificarTrabalhoDoIrmaoUseCase } from './unificar-trabalho-do-irmao.use-case';

const ctx: AuthContext = {
  uid: 'admin',
  tenantId: 't1',
  roleId: 'r1',
  permissions: ['member:update', 'memberCentral:manage'],
};

async function cenario(membro: object, trabalhos?: { empresa: string; atual: boolean }[]) {
  const memberRepository = new InMemoryMemberRepository();
  const memberCentralProfileRepository = new InMemoryMemberCentralProfileRepository();
  await memberRepository.create({
    id: 'm1',
    tenantId: 't1',
    situacao: 'ativo',
    deletedAt: null,
    ...membro,
  } as unknown as Member);
  if (trabalhos) {
    await memberCentralProfileRepository.create({
      id: 'p1',
      tenantId: 't1',
      memberId: 'm1',
      historicoProfissional: trabalhos,
      deletedAt: null,
    } as unknown as MemberCentralProfile);
  }
  const caso = new UnificarTrabalhoDoIrmaoUseCase({
    memberRepository,
    memberCentralProfileRepository,
    clock: new FixedClock(new Date('2027-01-02T00:00:00Z')),
    idGenerator: new SequentialIdGenerator(),
  });
  return {
    unir: async (escolha?: 'atual' | 'antigo') => {
      const r = await caso.execute(ctx, { memberId: 'm1', escolha });
      return r.ok ? r.value : r.error;
    },
    ler: async () => {
      const m = (await memberRepository.findById('m1'))!;
      const p = await memberCentralProfileRepository.findByMemberId('t1', 'm1');
      return {
        antigo: m.empresa,
        hoje: empresaAtual(m, p),
        trabalhos: (p?.historicoProfissional ?? []).map((t) => `${t.empresa}:${t.atual}`),
      };
    },
  };
}

describe('UnificarTrabalhoDoIrmaoUseCase', () => {
  it('leva a empresa para "Onde trabalhou", cria o perfil que falta e guarda o campo antigo', async () => {
    const c = await cenario({ empresa: 'Comércio' });
    expect(await c.unir()).toBe('unido');
    expect(await c.ler()).toEqual({
      antigo: 'Comércio',
      hoje: 'Comércio',
      trabalhos: ['Comércio:true'],
    });
    expect(await c.unir()).toBe('nada');
  });

  it('de quem se aposentou, entra como trabalho anterior', async () => {
    const c = await cenario({ empresa: 'Comércio', situacaoProfissional: 'aposentado' });
    await c.unir();
    expect(await c.ler()).toMatchObject({ hoje: null, trabalhos: ['Comércio:false'] });
  });

  it('mesma empresa não se repete, com acento ou sem', async () => {
    const c = await cenario({ empresa: 'comercio' }, [{ empresa: 'Comércio', atual: true }]);
    expect(await c.unir()).toBe('unido');
    expect((await c.ler()).trabalhos).toEqual(['Comércio:true']);
  });

  it('outra empresa atual espera a escolha', async () => {
    const c = await cenario({ empresa: 'A' }, [{ empresa: 'B', atual: true }]);
    expect(await c.unir()).toBe('decidir');
    await c.unir('antigo');
    expect((await c.ler()).trabalhos).toEqual(['B:true', 'A:true']);
  });
});

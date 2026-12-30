import { describe, expect, it } from 'vitest';
import type { AuthContext } from '../../../shared/auth-context';
import { FixedClock, InMemoryMemberRepository } from '../../../test/fakes';
import type { Member } from '../entities/member.entity';
import { ListUpcomingAnniversariesUseCase } from './list-upcoming-anniversaries.use-case';

const HOJE = new Date('2026-03-12T12:00:00Z');

const ctx: AuthContext = {
  uid: 'membro-1',
  tenantId: 't1',
  roleId: 'role-membro',
  permissions: ['member:read'],
};

function buildMember(overrides: Partial<Member> = {}): Member {
  return {
    id: 'member-1',
    tenantId: 't1',
    userId: 'membro-1',
    nomeCompleto: 'Fulano de Tal',
    fotoUrl: null,
    email: 'fulano@example.com',
    telefone: null,
    whatsapp: null,
    endereco: null,
    dataNascimento: null,
    dataIniciacao: null,
    dataElevacao: null,
    dataExaltacao: null,
    cim: '001',
    grau: 'mestre',
    cargoAtualId: null,
    situacao: 'ativo',
    lojaId: 't1',
    potencia: 'GOB',
    profissao: null,
    empresa: null,
    estadoCivil: null,
    conjugeNome: null,
    conjugeDataNascimento: null,
    conjugeAniversarioDia: null,
    conjugeAniversarioMes: null,
    filhos: [],
    biografia: null,
    redesSociais: { instagram: null, facebook: null, linkedin: null },
    observacoes: null,
    autorizaDivulgacaoExterna: false,
    dataFalecimento: null,
    mensagemHomenagem: null,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
    createdBy: 'admin-1',
    updatedBy: 'admin-1',
    deletedAt: null,
    status: 'active',
    ativo: true,
    ...overrides,
  };
}

function buildUseCase() {
  const memberRepository = new InMemoryMemberRepository();
  const useCase = new ListUpcomingAnniversariesUseCase({
    memberRepository,
    clock: new FixedClock(HOJE),
  });
  return { useCase, memberRepository };
}

describe('ListUpcomingAnniversariesUseCase', () => {
  it('inclui um Irmão cuja data de iniciação cai dentro da janela de 7 dias', async () => {
    const { useCase, memberRepository } = buildUseCase();
    await memberRepository.create(buildMember({ dataIniciacao: new Date('2015-03-12') }));

    const result = await useCase.execute(ctx);

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      memberId: 'member-1',
      kind: 'iniciacao',
      diasAte: 0,
      anosCompletos: 11,
      dia: 12,
      mes: 3,
    });
  });

  it('não inclui datas fora da janela', async () => {
    const { useCase, memberRepository } = buildUseCase();
    await memberRepository.create(buildMember({ dataIniciacao: new Date('2015-06-01') }));

    const result = await useCase.execute(ctx);

    expect(result).toHaveLength(0);
  });

  it('gera uma entrada por data cadastrada, sem Elevação nem Exaltação', async () => {
    const { useCase, memberRepository } = buildUseCase();
    await memberRepository.create(
      buildMember({
        dataIniciacao: new Date('2015-03-12'),
        dataNascimento: new Date('1980-03-13'),
        dataElevacao: new Date('2018-03-14'),
        dataExaltacao: new Date('2019-03-15'),
      }),
    );

    const result = await useCase.execute(ctx);

    expect(result).toHaveLength(2);
    expect(result.map((e) => e.kind).sort()).toEqual(['iniciacao', 'nascimento']);
  });

  it('com desde na segunda-feira, inclui dias já passados da semana fechada', async () => {
    const { useCase, memberRepository } = buildUseCase();
    // HOJE = quinta 12/03/2026; segunda = 09/03.
    await memberRepository.create(buildMember({ dataIniciacao: new Date('2015-03-10') }));
    const result = await useCase.execute(ctx, {
      desde: new Date('2026-03-09T12:00:00Z'),
      withinDays: 6,
    });
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ dia: 10, mes: 3, anoOcorrencia: 2026, anosCompletos: 11 });
  });

  it('exclui Irmãos com situação terminal (falecido/transferido)', async () => {
    const { useCase, memberRepository } = buildUseCase();
    await memberRepository.create(
      buildMember({ dataIniciacao: new Date('2015-03-12'), situacao: 'falecido' }),
    );

    const result = await useCase.execute(ctx);

    expect(result).toHaveLength(0);
  });

  it('só inclui Irmãos ativos e seus familiares (licenciado e suspenso ficam fora)', async () => {
    const { useCase, memberRepository } = buildUseCase();
    await memberRepository.create(
      buildMember({ dataIniciacao: new Date('2015-03-12'), situacao: 'licenciado' }),
    );
    await memberRepository.create(
      buildMember({ id: 'member-2', dataIniciacao: new Date('2016-03-12'), situacao: 'suspenso' }),
    );

    const result = await useCase.execute(ctx);

    expect(result).toHaveLength(0);
  });

  it('ignora Irmão sem nenhuma data cadastrada', async () => {
    const { useCase, memberRepository } = buildUseCase();
    await memberRepository.create(buildMember());

    const result = await useCase.execute(ctx);

    expect(result).toHaveLength(0);
  });

  it('ordena por dias até a ocorrência, depois nome', async () => {
    const { useCase, memberRepository } = buildUseCase();
    await memberRepository.create(
      buildMember({ id: 'm1', nomeCompleto: 'Beltrano', dataIniciacao: new Date('2015-03-15') }),
    );
    await memberRepository.create(
      buildMember({ id: 'm2', nomeCompleto: 'Ana', dataIniciacao: new Date('2015-03-12') }),
    );

    const result = await useCase.execute(ctx);

    expect(result.map((e) => e.memberId)).toEqual(['m2', 'm1']);
  });

  it('inclui aniversário da cônjuge com o nome dela na entrada', async () => {
    const { useCase, memberRepository } = buildUseCase();
    await memberRepository.create(
      buildMember({
        conjugeNome: 'Christianne Silva Leão',
        conjugeDataNascimento: new Date('1985-03-13'),
        conjugeAniversarioDia: null,
        conjugeAniversarioMes: null,
        filhos: [],
      }),
    );

    const result = await useCase.execute(ctx);

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      kind: 'conjuge',
      conjugeNome: 'Christianne Silva Leão',
      diasAte: 1,
    });
  });

  it('inclui o próprio aniversário do Irmão sem ano conhecido (fallback dia/mês)', async () => {
    const { useCase, memberRepository } = buildUseCase();
    await memberRepository.create(
      buildMember({ dataNascimento: null, aniversarioDia: 13, aniversarioMes: 3 }),
    );

    const result = await useCase.execute(ctx);

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ kind: 'nascimento', diasAte: 1, dia: 13, mes: 3 });
  });

  it('nunca usa o fallback de dia/mês do próprio Irmão quando já tem data completa', async () => {
    const { useCase, memberRepository } = buildUseCase();
    await memberRepository.create(
      buildMember({
        dataNascimento: new Date('1985-06-01'),
        aniversarioDia: 13,
        aniversarioMes: 3,
      }),
    );

    const result = await useCase.execute(ctx);

    expect(result).toHaveLength(0);
  });

  it('inclui aniversário da cônjuge sem ano conhecido (fallback dia/mês)', async () => {
    const { useCase, memberRepository } = buildUseCase();
    await memberRepository.create(
      buildMember({
        conjugeNome: 'Christianne Silva Leão',
        conjugeDataNascimento: null,
        conjugeAniversarioDia: 13,
        conjugeAniversarioMes: 3,
      }),
    );

    const result = await useCase.execute(ctx);

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      kind: 'conjuge',
      conjugeNome: 'Christianne Silva Leão',
      diasAte: 1,
    });
  });

  it('nunca usa o fallback de dia/mês quando a cônjuge já tem data completa', async () => {
    const { useCase, memberRepository } = buildUseCase();
    await memberRepository.create(
      buildMember({
        conjugeDataNascimento: new Date('1985-06-01'),
        conjugeAniversarioDia: 13,
        conjugeAniversarioMes: 3,
      }),
    );

    const result = await useCase.execute(ctx);

    expect(result).toHaveLength(0);
  });

  it('nunca lembra o aniversário da cunhada quando o Irmão é viúvo, mas mantém os filhos', async () => {
    const { useCase, memberRepository } = buildUseCase();
    await memberRepository.create(
      buildMember({
        id: 'viuvo-data-completa',
        estadoCivil: 'viuvo',
        conjugeNome: 'Cunhada',
        conjugeDataNascimento: new Date('1960-03-13'),
      }),
    );
    await memberRepository.create(
      buildMember({
        id: 'viuvo-dia-mes',
        estadoCivil: 'viuvo',
        conjugeNome: 'Cunhada',
        conjugeAniversarioDia: 13,
        conjugeAniversarioMes: 3,
        filhos: [{ id: 'f1', nome: 'Sobrinho', aniversarioDia: 14, aniversarioMes: 3 }],
      }),
    );

    const result = await useCase.execute(ctx);

    expect(result.map((r) => r.kind)).toEqual(['filho']);
  });

  it('inclui aniversário de filho cadastrado', async () => {
    const { useCase, memberRepository } = buildUseCase();
    await memberRepository.create(
      buildMember({
        filhos: [{ id: 'filho-1', nome: 'Pedro', aniversarioDia: 13, aniversarioMes: 3 }],
      }),
    );

    const result = await useCase.execute(ctx);

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ kind: 'filho', filhoNome: 'Pedro', diasAte: 1 });
  });

  it('rejeita quem não tem permissão member:read', async () => {
    const { useCase } = buildUseCase();
    const ctxSemPermissao: AuthContext = { ...ctx, permissions: [] };

    await expect(useCase.execute(ctxSemPermissao)).rejects.toThrow(
      'Permissão ausente: member:read.',
    );
  });

  describe('aceite tácito (19/12/2026)', () => {
    it('mostra aniversário com idade e Iniciação de outro Irmão', async () => {
      const { useCase, memberRepository } = buildUseCase();
      await memberRepository.create(
        buildMember({
          id: 'outro',
          userId: 'outro-user',
          dataNascimento: new Date('1980-03-13'),
          dataIniciacao: new Date('2010-03-13'),
        }),
      );
      const result = await useCase.execute(ctx);
      expect(result).toHaveLength(2);
      const nascimento = result.find((r) => r.kind === 'nascimento');
      expect(nascimento).toMatchObject({ anosCompletos: 46, anoConhecido: true });
    });

    it('mostra cônjuge e filhos de outro Irmão, sem idade quando não há ano', async () => {
      const { useCase, memberRepository } = buildUseCase();
      await memberRepository.create(
        buildMember({
          id: 'outro',
          userId: 'outro-user',
          conjugeNome: 'Cunhada',
          conjugeAniversarioDia: 13,
          conjugeAniversarioMes: 3,
          conjugeWhatsapp: '64999990000',
          filhos: [{ id: 'f1', nome: 'Sobrinho', aniversarioDia: 14, aniversarioMes: 3 }],
        }),
      );
      const result = await useCase.execute(ctx);
      expect(result.map((r) => r.kind).sort()).toEqual(['conjuge', 'filho']);
      expect(result.every((r) => r.anoConhecido === false)).toBe(true);
      expect(result.find((r) => r.kind === 'conjuge')?.familiarWhatsapp).toBe('64999990000');
      expect(result.find((r) => r.kind === 'filho')?.filhoId).toBe('f1');
    });
  });
});

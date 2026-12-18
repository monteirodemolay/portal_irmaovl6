import { describe, expect, it } from 'vitest';
import type { AuthContext } from '../../../shared/auth-context';
import {
  FixedClock,
  InMemoryMemberRepository,
  InMemoryPublicationSettingsRepository,
} from '../../../test/fakes';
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
  const publicationSettingsRepository = new InMemoryPublicationSettingsRepository();
  const useCase = new ListUpcomingAnniversariesUseCase({
    memberRepository,
    publicationSettingsRepository,
    clock: new FixedClock(HOJE),
  });
  return { useCase, memberRepository, publicationSettingsRepository };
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

  it('gera uma entrada por data cadastrada, quando várias caem na janela', async () => {
    const { useCase, memberRepository } = buildUseCase();
    await memberRepository.create(
      buildMember({
        dataIniciacao: new Date('2015-03-12'),
        dataElevacao: new Date('2018-03-14'),
      }),
    );

    const result = await useCase.execute(ctx);

    expect(result).toHaveLength(2);
    expect(result.map((e) => e.kind).sort()).toEqual(['elevacao', 'iniciacao']);
  });

  it('exclui Irmãos com situação terminal (falecido/transferido)', async () => {
    const { useCase, memberRepository } = buildUseCase();
    await memberRepository.create(
      buildMember({ dataIniciacao: new Date('2015-03-12'), situacao: 'falecido' }),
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

  describe('privacidade de outro Irmão (A3)', () => {
    function settings(memberId: string, blocks: Partial<Record<string, boolean>>) {
      const fechado = {
        apresentacao: false,
        informacoesPessoais: false,
        profissional: false,
        empresa: false,
        informacoesMaconicas: false,
        competencias: false,
        servicos: false,
        afiliacoes: false,
        endereco: false,
        memoriaFotografica: false,
      };
      return {
        id: `ps-${memberId}`,
        tenantId: 't1',
        memberId,
        profilePublished: true,
        blocks: { ...fechado, ...blocks },
        contacts: { telefone: false, whatsapp: false, email: false },
        externalLinks: {
          whatsapp: false,
          instagram: false,
          facebook: false,
          linkedin: false,
          lattes: false,
          site: false,
        },
        suspendedAt: null,
        suspendedBy: null,
        suspendedReason: null,
        createdAt: new Date('2026-01-01'),
        updatedAt: new Date('2026-01-01'),
        createdBy: 'x',
        updatedBy: 'x',
        deletedAt: null,
        status: 'active' as const,
        ativo: true,
      };
    }

    it('esconde aniversário e datas maçônicas de quem não autorizou', async () => {
      const { useCase, memberRepository, publicationSettingsRepository } = buildUseCase();
      await memberRepository.create(
        buildMember({
          id: 'outro',
          userId: 'outro-user',
          dataNascimento: new Date('1980-03-13'),
          dataIniciacao: new Date('2010-03-13'),
        }),
      );
      await publicationSettingsRepository.create(settings('outro', {}));
      expect(await useCase.execute(ctx)).toHaveLength(0);
    });

    it('mostra só dia e mês do aniversário autorizado, sem ano nem idade', async () => {
      const { useCase, memberRepository, publicationSettingsRepository } = buildUseCase();
      await memberRepository.create(
        buildMember({ id: 'outro', userId: 'outro-user', dataNascimento: new Date('1980-03-13') }),
      );
      await publicationSettingsRepository.create(settings('outro', { informacoesPessoais: true }));
      const [entrada] = await useCase.execute(ctx);
      expect(entrada).toMatchObject({ kind: 'nascimento', dia: 13, mes: 3, anosCompletos: 0 });
      expect(entrada!.data.getFullYear()).not.toBe(1980);
    });

    it('nunca mostra cônjuge e filhos de outro Irmão', async () => {
      const { useCase, memberRepository } = buildUseCase();
      await memberRepository.create(
        buildMember({
          id: 'outro',
          userId: 'outro-user',
          conjugeNome: 'Cunhada',
          conjugeAniversarioDia: 13,
          conjugeAniversarioMes: 3,
          filhos: [{ nome: 'Sobrinho', aniversarioDia: 14, aniversarioMes: 3 }],
        } as Partial<Member>),
      );
      expect(await useCase.execute(ctx)).toHaveLength(0);
    });

    it('sem o repositório de privacidade, devolve só as datas do próprio Irmão', async () => {
      const memberRepository = new InMemoryMemberRepository();
      const useCase = new ListUpcomingAnniversariesUseCase({
        memberRepository,
        clock: new FixedClock(HOJE),
      });
      await memberRepository.create(buildMember({ dataIniciacao: new Date('2015-03-12') }));
      await memberRepository.create(
        buildMember({ id: 'outro', userId: 'outro-user', dataIniciacao: new Date('2015-03-12') }),
      );
      const result = await useCase.execute(ctx);
      expect(result.map((r) => r.memberId)).toEqual(['member-1']);
    });
  });
});

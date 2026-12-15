import { describe, expect, it } from 'vitest';
import type { AuthContext } from '../../../shared/auth-context';
import {
  FixedClock,
  InMemoryBoardPositionAssignmentRepository,
  InMemoryBoardTermRepository,
  InMemoryMemberRepository,
  InMemoryNewsRepository,
  SequentialIdGenerator,
} from '../../../test/fakes';
import type { BoardPositionAssignment } from '../../governance/entities/board-position-assignment.entity';
import type { BoardTerm } from '../../governance/entities/board-term.entity';
import type { Member } from '../../membership/entities/member.entity';
import { PALAVRA_DO_VENERAVEL_CATEGORIA } from '../entities/news.entity';
import {
  PublishPalavraDoVeneravelUseCase,
  type PublishPalavraDoVeneravelInput,
} from './publish-palavra-do-veneravel.use-case';

const veneravelCtx: AuthContext = {
  uid: 'user-veneravel',
  tenantId: 't1',
  roleId: 'membro',
  permissions: ['news:read'],
};

const irmaoCtx: AuthContext = {
  uid: 'user-irmao',
  tenantId: 't1',
  roleId: 'membro',
  permissions: ['news:read'],
};

const adminCtx: AuthContext = {
  uid: 'user-admin',
  tenantId: 't1',
  roleId: 'admin',
  permissions: ['news:manage'],
};

const input: PublishPalavraDoVeneravelInput = {
  titulo: 'Palavra do Venerável - 14/12/2026',
  subtitulo: 'Uma reflexão',
  slug: 'palavra-do-veneravel-14-12-2026',
  imagemCapaUrl: null,
  conteudoHtml: '<p>Meus queridos Irmãos,</p>',
  publicar: true,
};

function buildMember(userId: string): Member {
  return {
    id: 'member-veneravel',
    tenantId: 't1',
    userId,
    nomeCompleto: 'Dino Moraes de Sousa',
    fotoUrl: null,
    email: 'veneravel@vl6.org.br',
    telefone: null,
    whatsapp: null,
    endereco: null,
    dataNascimento: null,
    dataIniciacao: null,
    dataElevacao: null,
    dataExaltacao: null,
    cim: '1',
    grau: 'mestre',
    cargoAtualId: null,
    situacao: 'ativo',
    lojaId: 't1',
    potencia: 'GLEG',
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
    createdAt: new Date('2025-01-01'),
    updatedAt: new Date('2025-01-01'),
    createdBy: 'admin-1',
    updatedBy: 'admin-1',
    deletedAt: null,
    status: 'active',
    ativo: true,
  };
}

async function buildUseCase() {
  const newsRepository = new InMemoryNewsRepository();
  const boardTermRepository = new InMemoryBoardTermRepository();
  const boardPositionAssignmentRepository =
    new InMemoryBoardPositionAssignmentRepository();
  const memberRepository = new InMemoryMemberRepository();

  const term: BoardTerm = {
    id: 'term-1',
    tenantId: 't1',
    nome: '2026/2027',
    periodoInicio: new Date('2026-01-01'),
    periodoFim: new Date('2027-12-31'),
    createdAt: new Date('2025-12-01'),
    updatedAt: new Date('2025-12-01'),
    createdBy: 'admin-1',
    updatedBy: 'admin-1',
    deletedAt: null,
    status: 'active',
    ativo: true,
  };
  await boardTermRepository.create(term);
  await memberRepository.create(buildMember('user-veneravel'));
  const assignment: BoardPositionAssignment = {
    id: 'assignment-1',
    tenantId: 't1',
    gestaoId: 'term-1',
    memberId: 'member-veneravel',
    cargo: 'veneravel_mestre',
    ordem: 1,
    createdAt: new Date('2025-12-01'),
    updatedAt: new Date('2025-12-01'),
    createdBy: 'admin-1',
    updatedBy: 'admin-1',
    deletedAt: null,
    status: 'active',
    ativo: true,
  };
  await boardPositionAssignmentRepository.create(assignment);

  const useCase = new PublishPalavraDoVeneravelUseCase({
    newsRepository,
    boardTermRepository,
    boardPositionAssignmentRepository,
    memberRepository,
    clock: new FixedClock(new Date('2026-12-14T12:00:00Z')),
    idGenerator: new SequentialIdGenerator(),
  });
  return { useCase, newsRepository };
}

describe('PublishPalavraDoVeneravelUseCase', () => {
  it('o Venerável da Gestão vigente publica mesmo sendo só membro no RBAC', async () => {
    const { useCase } = await buildUseCase();
    const result = await useCase.execute(veneravelCtx, input);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.categoria).toBe(PALAVRA_DO_VENERAVEL_CATEGORIA);
    expect(result.value.publicado).toBe(true);
    expect(result.value.autorId).toBe('user-veneravel');
    expect(result.value.destaque).toBe(false);
    expect(result.value.publicarPortalPublico).toBe(true);
  });

  it('outro Irmão não publica', async () => {
    const { useCase } = await buildUseCase();
    const result = await useCase.execute(irmaoCtx, input);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe('forbidden');
  });

  it('a Administração pode apoiar e salvar rascunho', async () => {
    const { useCase } = await buildUseCase();
    const result = await useCase.execute(adminCtx, { ...input, publicar: false });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.publicado).toBe(false);
    expect(result.value.status).toBe('draft');
    expect(result.value.dataPublicacao).toBeNull();
  });

  it('agenda para o dia certo sem publicar antes e sem evento', async () => {
    const { useCase } = await buildUseCase();
    const result = await useCase.execute(veneravelCtx, {
      ...input,
      publicar: false,
      agendadoPara: new Date('2026-12-21T03:00:00Z'),
      assinanteMemberId: 'member-veneravel',
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.publicado).toBe(false);
    expect(result.value.status).toBe('draft');
    expect(result.value.dataPublicacao).toBeNull();
    expect(result.value.publicarEm?.toISOString()).toBe('2026-12-21T03:00:00.000Z');
    expect(result.value.eventId).toBeNull();
    expect(result.value.palavraAssinanteMemberId).toBe('member-veneravel');
  });

  it('não edita registro de outra editoria por este caminho', async () => {
    const { useCase, newsRepository } = await buildUseCase();
    const created = await useCase.execute(veneravelCtx, input);
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    await newsRepository.update({ ...created.value, categoria: 'Notícias VL6' });
    const result = await useCase.execute(veneravelCtx, {
      ...input,
      id: created.value.id,
    });
    expect(result.ok).toBe(false);
  });
});

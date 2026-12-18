'use server';

import { randomBytes, randomUUID } from 'node:crypto';
import type { Member, User } from '@vl6/domain';
import { createServerContainer, getAdminAuth, syncUserClaims } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { TEST_MEMBER_NAME, TEST_USER_EMAIL } from '@/lib/auth/test-user';

export interface TestUserActionState {
  error?: string;
  success?: string;
  temporaryPassword?: string;
}

type Container = ReturnType<typeof createServerContainer>;

function generateTestPassword(): string {
  return randomBytes(18).toString('base64url');
}

async function requireTestUserAdmin() {
  const session = await requireSession();
  const permissions = session.authContext.permissions;
  if (!permissions.includes('user:manage') || !permissions.includes('member:manage')) {
    throw new Error('Sem permissão para administrar a conta teste.');
  }
  return session;
}

async function findExisting(container: Container, tenantId: string) {
  const user = await container.repositories.user.findByEmail(tenantId, TEST_USER_EMAIL);
  let member: Member | null = null;
  if (user?.memberId) member = await container.repositories.member.findById(user.memberId);
  if (!member && user) {
    member = await container.repositories.member.findByUserId(tenantId, user.id);
  }
  if (!member) {
    const page = await container.repositories.member.search(
      { tenantId, nome: TEST_MEMBER_NAME, incluirContaTeste: true },
      { limit: 20 },
    );
    member =
      page.items.find((item) => item.contaTeste === true && item.email === TEST_USER_EMAIL) ?? null;
  }
  return { user, member };
}

function assertCommonRole(role: { chave: string; permissoes: string[] } | null) {
  if (!role || role.chave !== 'membro') {
    throw new Error('Papel comum “membro” não encontrado neste tenant.');
  }
  const forbidden = role.permissoes.filter(
    (permission) =>
      permission.endsWith(':manage') ||
      permission === 'tenant:manage' ||
      permission === 'news:create',
  );
  if (forbidden.length > 0) {
    throw new Error('O papel “membro” ganhou permissões administrativas; conta teste não criada.');
  }
}

async function audit(
  container: Container,
  tenantId: string,
  actorId: string,
  acao: 'create' | 'update',
  user: User,
  member: Member,
  estado: string,
) {
  await container.useCases.recordAuditEntry.execute({
    tenantId,
    entidade: 'testUser',
    entidadeId: user.id,
    acao,
    valorAnterior: null,
    valorNovo: {
      email: TEST_USER_EMAIL,
      memberId: member.id,
      papel: 'membro',
      contaTeste: true,
      estado,
    },
    usuarioId: actorId,
    ip: null,
    dispositivo: null,
  });
}

export async function createTestUserAction(
  _prev: TestUserActionState,
  _formData: FormData,
): Promise<TestUserActionState> {
  let createdAuthUid: string | null = null;
  let createdMember: Member | null = null;
  try {
    const session = await requireTestUserAdmin();
    const tenantId = session.authContext.tenantId;
    const container = createServerContainer();
    const existing = await findExisting(container, tenantId);
    if (existing.user && existing.member) {
      return {
        error:
          'A conta teste já existe. Use “Gerar nova senha” ou “Reativar conta teste”, sem criar outra.',
      };
    }
    if (existing.user && existing.user.contaTeste !== true) {
      return {
        error: 'Já existe um usuário real com o e-mail reservado ao teste. Nada foi alterado.',
      };
    }
    if (existing.member && existing.member.contaTeste !== true) {
      return {
        error: 'Já existe um cadastro real com os dados reservados ao teste. Nada foi alterado.',
      };
    }

    const [role, tenant] = await Promise.all([
      container.repositories.role.findByKey(tenantId, 'membro'),
      container.repositories.tenant.findById(tenantId),
    ]);
    assertCommonRole(role);
    if (!tenant) return { error: 'Loja não encontrada. Nada foi criado.' };

    const password = generateTestPassword();
    const auth = getAdminAuth();
    let authUser;
    try {
      authUser = await auth.createUser({
        email: TEST_USER_EMAIL,
        password,
        displayName: TEST_MEMBER_NAME,
        disabled: false,
        emailVerified: false,
      });
      createdAuthUid = authUser.uid;
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code !== 'auth/email-already-exists') throw error;
      authUser = await auth.getUserByEmail(TEST_USER_EMAIL);
      await auth.updateUser(authUser.uid, {
        password,
        displayName: TEST_MEMBER_NAME,
        disabled: false,
      });
    }

    const now = new Date();
    let member = existing.member;
    if (!member) {
      member = {
        id: randomUUID(),
        tenantId,
        createdAt: now,
        updatedAt: now,
        createdBy: session.user.id,
        updatedBy: session.user.id,
        deletedAt: null,
        status: 'active',
        ativo: true,
        userId: authUser.uid,
        nomeCompleto: TEST_MEMBER_NAME,
        fotoUrl: null,
        email: TEST_USER_EMAIL,
        telefone: null,
        whatsapp: null,
        endereco: null,
        dataNascimento: null,
        aniversarioDia: null,
        aniversarioMes: null,
        dataIniciacao: null,
        dataElevacao: null,
        dataExaltacao: null,
        cim: null,
        grau: 'companheiro',
        cargoAtualId: null,
        situacao: 'ativo',
        dataFalecimento: null,
        mensagemHomenagem: null,
        lojaId: tenantId,
        potencia: tenant.potencia,
        profissao: null,
        empresa: null,
        estadoCivil: null,
        conjugeNome: null,
        conjugeDataNascimento: null,
        dataCasamento: null,
        conjugeAniversarioDia: null,
        conjugeAniversarioMes: null,
        filhos: [],
        biografia: null,
        redesSociais: { instagram: null, facebook: null, linkedin: null },
        observacoes:
          'Conta técnica invisível de conferência do Portal do Irmão comum. Não representa um Irmão da Loja.',
        autorizaDivulgacaoExterna: false,
        grauFilosofico: null,
        mostrarGrauFilosofico: false,
        fotoAjuste: null,
        contaTeste: true,
      };
      await container.repositories.member.create(member);
      createdMember = member;
      await container.repositories.memberSituationRecord.create({
        id: randomUUID(),
        tenantId,
        createdAt: now,
        updatedAt: now,
        createdBy: session.user.id,
        updatedBy: session.user.id,
        deletedAt: null,
        status: 'active',
        ativo: true,
        memberId: member.id,
        situacao: 'ativo',
        motivo: 'outro',
        motivoOutroDescricao: 'Conta técnica invisível de conferência do Portal.',
        dataInicio: now,
        dataFim: null,
        lojaId: tenantId,
        potencia: tenant.potencia,
        documentoNumero: null,
        documentoData: null,
        observacoes: 'Não representa um Irmão da Loja.',
        anexos: [],
        vigente: true,
        dataInicioEstimada: false,
        justificativaEdicaoRetroativa: null,
        origem: null,
        sourceCode: null,
        sourceLabel: null,
        recordKind: null,
        lojaOrigemId: null,
        lojaDestinoId: null,
        importBatchId: null,
      });
    } else {
      member = {
        ...member,
        userId: authUser.uid,
        nomeCompleto: TEST_MEMBER_NAME,
        email: TEST_USER_EMAIL,
        grau: 'companheiro',
        situacao: 'ativo',
        contaTeste: true,
        updatedAt: now,
        updatedBy: session.user.id,
      };
      await container.repositories.member.update(member);
    }

    const user: User = existing.user
      ? {
          ...existing.user,
          email: TEST_USER_EMAIL,
          memberId: member.id,
          roleId: role!.id,
          statusConta: 'active',
          contaTeste: true,
          updatedAt: now,
          updatedBy: session.user.id,
        }
      : {
          id: authUser.uid,
          tenantId,
          createdAt: now,
          updatedAt: now,
          createdBy: session.user.id,
          updatedBy: session.user.id,
          deletedAt: null,
          status: 'active',
          ativo: true,
          email: TEST_USER_EMAIL,
          memberId: member.id,
          roleId: role!.id,
          mfaHabilitado: false,
          ultimoLogin: null,
          statusConta: 'active',
          contaTeste: true,
        };
    if (existing.user) await container.repositories.user.update(user);
    else await container.repositories.user.create(user);

    await syncUserClaims(user, role!);
    await audit(container, tenantId, session.user.id, 'create', user, member, 'criada');
    return {
      success:
        'Conta teste criada como Irmão comum. Guarde a senha agora: ela aparece só nesta tela e não fica registrada.',
      temporaryPassword: password,
    };
  } catch (error) {
    // Reversão de falha parcial: não deixar Auth órfão utilizável nem
    // cadastro teste visível. O histórico de auditoria permanece.
    try {
      const container = createServerContainer();
      if (createdMember) {
        await container.repositories.member.update({
          ...createdMember,
          deletedAt: new Date(),
          status: 'inactive',
          ativo: false,
          updatedAt: new Date(),
        });
      }
      if (createdAuthUid) await getAdminAuth().deleteUser(createdAuthUid);
    } catch {
      // A mensagem principal continua sendo a falha original.
    }
    return {
      error:
        error instanceof Error
          ? error.message
          : 'Não foi possível criar a conta teste. Nada foi publicado.',
    };
  }
}

async function loadCompleteTestUser() {
  const session = await requireTestUserAdmin();
  const tenantId = session.authContext.tenantId;
  const container = createServerContainer();
  const { user, member } = await findExisting(container, tenantId);
  if (!user || !member) throw new Error('Conta teste ainda não foi criada.');
  if (
    user.contaTeste !== true ||
    member.contaTeste !== true ||
    user.email !== TEST_USER_EMAIL ||
    member.email !== TEST_USER_EMAIL ||
    user.memberId !== member.id ||
    member.userId !== user.id
  ) {
    throw new Error('Vínculo da conta teste divergente. Nada foi alterado.');
  }
  const role = await container.repositories.role.findById(user.roleId);
  assertCommonRole(role);
  return { session, tenantId, container, user, member, role: role! };
}

export async function resetTestUserPasswordAction(
  _prev: TestUserActionState,
  _formData: FormData,
): Promise<TestUserActionState> {
  try {
    const { session, tenantId, container, user, member, role } = await loadCompleteTestUser();
    const password = generateTestPassword();
    await getAdminAuth().updateUser(user.id, { password, disabled: false });
    const updated: User = {
      ...user,
      statusConta: 'active',
      updatedAt: new Date(),
      updatedBy: session.user.id,
    };
    await container.repositories.user.update(updated);
    await syncUserClaims(updated, role);
    await audit(container, tenantId, session.user.id, 'update', updated, member, 'nova-senha');
    return {
      success: 'Nova senha gerada e conta reativada. Guarde agora: ela não fica registrada.',
      temporaryPassword: password,
    };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : 'Não foi possível gerar nova senha.',
    };
  }
}

export async function blockTestUserAction(
  _prev: TestUserActionState,
  _formData: FormData,
): Promise<TestUserActionState> {
  try {
    const { session, tenantId, container, user, member } = await loadCompleteTestUser();
    const updated: User = {
      ...user,
      statusConta: 'blocked',
      updatedAt: new Date(),
      updatedBy: session.user.id,
    };
    await container.repositories.user.update(updated);
    const auth = getAdminAuth();
    await auth.updateUser(user.id, { disabled: true });
    await auth.revokeRefreshTokens(user.id);
    await audit(container, tenantId, session.user.id, 'update', updated, member, 'bloqueada');
    return {
      success:
        'Conta teste bloqueada e sessões revogadas. O cadastro oculto foi mantido para auditoria.',
    };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : 'Não foi possível bloquear a conta teste.',
    };
  }
}

export async function reactivateTestUserAction(
  _prev: TestUserActionState,
  _formData: FormData,
): Promise<TestUserActionState> {
  try {
    const { session, tenantId, container, user, member, role } = await loadCompleteTestUser();
    await getAdminAuth().updateUser(user.id, { disabled: false });
    const updated: User = {
      ...user,
      statusConta: 'active',
      updatedAt: new Date(),
      updatedBy: session.user.id,
    };
    await container.repositories.user.update(updated);
    await syncUserClaims(updated, role);
    await audit(container, tenantId, session.user.id, 'update', updated, member, 'reativada');
    return {
      success: 'Conta teste reativada. Se a senha foi perdida, use “Gerar nova senha”.',
    };
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : 'Não foi possível reativar a conta teste.',
    };
  }
}

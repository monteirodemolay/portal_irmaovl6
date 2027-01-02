'use server';

import { revalidatePath } from 'next/cache';
import {
  FRATERNAL_AFFILIATION_KINDS,
  familyPersonSchema,
  personFraternalRecordSchema,
  type FamilyPersonRefKind,
  type FraternalAffiliationKind,
  type FraternalUnitKind,
} from '@vl6/shared';
import { hasPermission, type DecisaoDeElo } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import {
  uploadFamilyPersonPhoto,
  validatePhotoFile,
} from '@/lib/family-legacy/family-person-photo-upload';
import { findOwnMember } from '@/lib/membership/find-own-member';
import { PORTAL_IRMAO_BASE } from '@/lib/membership/portal-paths';

/**
 * Página da pessoa (30/12/2026): dados e foto de um familiar, elo de ligação
 * com outros cadastros e vínculos paramaçônicos. Edita quem cadastrou a
 * pessoa ou a Gestão (`member:update`); o servidor confere em cada ação.
 */
export interface PessoaActionState {
  error: string | null;
  success?: string | null;
}

function revalidar() {
  revalidatePath(`${PORTAL_IRMAO_BASE}/comunidade`, 'layout');
  revalidatePath(`${PORTAL_IRMAO_BASE}/meu-perfil`);
  revalidatePath(`${PORTAL_IRMAO_BASE}/legado`);
  revalidatePath(`${PORTAL_IRMAO_BASE}/arvore/[memberId]`, 'page');
}

function texto(formData: FormData, nome: string): string | null {
  const valor = formData.get(nome);
  return typeof valor === 'string' && valor.trim() ? valor.trim() : null;
}

async function contexto() {
  const session = await requireSession();
  const container = createServerContainer();
  const member = await findOwnMember(session);
  return {
    session,
    container,
    ctx: session.authContext,
    meuId: member?.id ?? null,
    gestao: hasPermission(session.authContext, 'member:update'),
  };
}

export async function salvarPessoaAction(
  _prev: PessoaActionState,
  formData: FormData,
): Promise<PessoaActionState> {
  const { container, ctx, meuId, gestao } = await contexto();
  const id = texto(formData, 'personId');
  const pessoa = id ? await container.repositories.familyPerson.findById(id) : null;
  if (!pessoa || pessoa.tenantId !== ctx.tenantId || pessoa.deletedAt) {
    return { error: 'Pessoa não encontrada.' };
  }
  if (!gestao && pessoa.managedByMemberId !== meuId) {
    return { error: 'Só quem cadastrou esta pessoa ou a Secretaria pode editar.' };
  }
  const foto = formData.get('foto');
  const novaFoto = foto instanceof File && foto.size > 0 ? foto : null;
  if (novaFoto) {
    const erro = validatePhotoFile(novaFoto);
    if (erro) return { error: erro };
  }
  const falecido = formData.get('falecido') === 'on';
  const falecimento = falecido ? texto(formData, 'dataFalecimento') : null;
  const sexo = texto(formData, 'sexo');
  const dados = {
    linkedMemberId: pessoa.linkedMemberId,
    nomeCompleto: texto(formData, 'nomeCompleto'),
    fotoUrl: pessoa.fotoUrl,
    dataNascimento: texto(formData, 'dataNascimento'),
    dataFalecimento: falecimento,
    lifeStatus: falecido ? 'deceased' : 'living',
    cidade: texto(formData, 'cidade'),
    estado: pessoa.estado,
    pais: pessoa.pais,
    biografia: texto(formData, 'biografia'),
    menorDeIdade: formData.get('menorDeIdade') === 'on',
    sexo: sexo === 'masculino' || sexo === 'feminino' ? sexo : null,
    fraternalLinkStatus: pessoa.fraternalLinkStatus,
    visibility: formData.get('mostrar') === 'on' ? 'members' : 'private',
    sourceKind: pessoa.sourceKind,
    sourceDescription: pessoa.sourceDescription,
  };
  // Menor de idade nunca fica visível aos Irmãos, mesmo com a caixa marcada.
  if (dados.menorDeIdade) dados.visibility = 'private';
  const conferido = familyPersonSchema.safeParse(dados);
  if (!conferido.success) {
    return { error: conferido.error.issues[0]?.message ?? 'Confira os dados.' };
  }
  const fotoUrl = novaFoto
    ? await uploadFamilyPersonPhoto(novaFoto, ctx.tenantId, pessoa.id)
    : pessoa.fotoUrl;
  const salvo = await container.useCases.updateFamilyPerson.execute(
    ctx,
    // A Gestão grava em nome de quem cadastrou; a Auditoria guarda quem fez.
    pessoa.managedByMemberId,
    pessoa.id,
    { ...conferido.data, fotoUrl },
  );
  if (!salvo.ok) return { error: salvo.error.message };
  // A visibilidade mora também no laço com quem cadastrou: os dois andam juntos.
  if (salvo.value.visibility !== pessoa.visibility) {
    const lacos = await container.repositories.familyRelationship.listByEndpoint(
      ctx.tenantId,
      'familyPerson',
      pessoa.id,
    );
    const dono = pessoa.managedByMemberId;
    await Promise.all(
      lacos
        .filter(
          (r) =>
            !r.deletedAt &&
            ((r.fromKind === 'member' && r.fromId === dono) ||
              (r.toKind === 'member' && r.toId === dono)),
        )
        .map((r) =>
          container.repositories.familyRelationship.update({
            ...r,
            visibility: salvo.value.visibility,
            updatedAt: new Date(),
            updatedBy: ctx.uid,
          }),
        ),
    );
  }
  // Cunhada ou filho: o nome e o aniversário do cadastro do Irmão acompanham a ficha.
  await container.useCases.sincronizarFamiliaDoIrmao.execute(ctx, {
    memberId: pessoa.managedByMemberId,
    vale: 'ficha',
    personId: pessoa.id,
  });
  revalidar();
  return { error: null, success: novaFoto ? 'Foto e dados guardados.' : 'Dados guardados.' };
}

export async function decidirEloAction(
  _prev: PessoaActionState,
  formData: FormData,
): Promise<PessoaActionState> {
  const { container, ctx, meuId } = await contexto();
  const id = texto(formData, 'personId');
  const kind = texto(formData, 'outroKind');
  const outroId = texto(formData, 'outroId');
  const decisao = texto(formData, 'decisao');
  if (
    !id ||
    !outroId ||
    (kind !== 'member' && kind !== 'familyPerson') ||
    !['mesma', 'diferente', 'desfazer'].includes(decisao ?? '')
  ) {
    return { error: 'Escolha inválida.' };
  }
  const r = await container.useCases.decideFamilyPersonLink.execute(
    ctx,
    meuId,
    id,
    { kind, id: outroId },
    decisao as DecisaoDeElo,
  );
  if (!r.ok) {
    return {
      error:
        kind === 'member' && decisao === 'mesma'
          ? 'Só a Secretaria ou o próprio Irmão confirma este elo.'
          : 'Você não pode mudar este elo.',
    };
  }
  revalidar();
  return { error: null, success: 'Guardado.' };
}

const UNIDADE_DA_ORDEM: Partial<Record<FraternalAffiliationKind, FraternalUnitKind>> = {
  mason: 'lodge',
  demolay: 'chapter',
  jobs_daughters: 'bethel',
  rainbow_girls: 'assembly',
  female_fraternity: 'fraternity',
};

/** Quem pode mexer nos vínculos fraternais: o próprio, quem cadastrou a pessoa ou a Gestão. */
async function donoDoVinculo(
  base: Awaited<ReturnType<typeof contexto>>,
  kind: FamilyPersonRefKind,
  id: string,
): Promise<string | null> {
  if (kind === 'member') {
    const membro = await base.container.repositories.member.findById(id);
    if (!membro || membro.tenantId !== base.ctx.tenantId) return null;
    return base.gestao || base.meuId === id ? id : null;
  }
  const pessoa = await base.container.repositories.familyPerson.findById(id);
  if (!pessoa || pessoa.tenantId !== base.ctx.tenantId || pessoa.deletedAt) return null;
  return base.gestao || pessoa.managedByMemberId === base.meuId ? pessoa.managedByMemberId : null;
}

export async function salvarVinculoParamaconicoAction(
  _prev: PessoaActionState,
  formData: FormData,
): Promise<PessoaActionState> {
  const base = await contexto();
  const { container, ctx } = base;
  const kind = texto(formData, 'personKind');
  const personId = texto(formData, 'personId');
  if (!personId || (kind !== 'member' && kind !== 'familyPerson')) {
    return { error: 'Pessoa inválida.' };
  }
  const dono = await donoDoVinculo(base, kind, personId);
  if (!dono) return { error: 'Você não pode editar os vínculos desta pessoa.' };

  // A unidade vem da lista da Loja (com página própria) ou é escrita à mão.
  const escolha = texto(formData, 'entidadeId');
  const entidadeId = escolha === 'outra' ? null : escolha;
  const entidade = entidadeId
    ? await container.repositories.paramasonicEntity.findById(entidadeId)
    : null;
  if (entidadeId && (!entidade || entidade.tenantId !== ctx.tenantId || entidade.deletedAt)) {
    return { error: 'Paramaçônica não encontrada.' };
  }
  if (!entidade && !texto(formData, 'unidadeNome')) {
    return { error: 'Escreva o nome do Capítulo, Bethel ou unidade.' };
  }
  const ordem = entidade?.kind ?? texto(formData, 'ordem');
  if (!ordem || !(FRATERNAL_AFFILIATION_KINDS as readonly string[]).includes(ordem)) {
    return { error: 'Escolha a ordem ou a paramaçônica.' };
  }
  const registro = personFraternalRecordSchema.safeParse({
    personKind: kind,
    personId,
    affiliationKind: ordem,
    organizacaoNome: null,
    unidadeTipo: UNIDADE_DA_ORDEM[ordem as FraternalAffiliationKind] ?? 'other',
    unidadeNome: entidade?.name ?? texto(formData, 'unidadeNome'),
    unidadeNumero: entidade?.unitNumber ?? texto(formData, 'unidadeNumero'),
    cidade: texto(formData, 'cidade'),
    estado: null,
    pais: null,
    potencia: null,
    rito: null,
    dataIniciacao: texto(formData, 'dataIniciacao'),
    dataElevacao: null,
    dataExaltacao: null,
    grau: null,
    cargos: (texto(formData, 'cargos') ?? '')
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean),
    titulos: [],
    passouAoOrienteEternoEm: null,
    resumoLegado: null,
    visibility: formData.get('mostrar') === 'on' ? 'members' : 'private',
    sourceKind: base.meuId === dono ? 'self_declaration' : 'lodge_record',
    sourceDescription: null,
    reviewStatus: 'draft',
  });
  if (!registro.success) {
    return { error: registro.error.issues[0]?.message ?? 'Confira os dados.' };
  }
  const criado = await container.useCases.createPersonFraternalRecord.execute(
    ctx,
    dono,
    registro.data,
  );
  if (!criado.ok) return { error: criado.error.message };
  revalidar();
  return { error: null, success: 'Vínculo guardado.' };
}

export async function excluirVinculoParamaconicoAction(
  _prev: PessoaActionState,
  formData: FormData,
): Promise<PessoaActionState> {
  const base = await contexto();
  const id = texto(formData, 'registroId');
  const registro = id ? await base.container.repositories.personFraternalRecord.findById(id) : null;
  if (!registro || registro.tenantId !== base.ctx.tenantId || registro.deletedAt) {
    return { error: 'Vínculo não encontrado.' };
  }
  if (!(await donoDoVinculo(base, registro.personKind, registro.personId))) {
    return { error: 'Você não pode excluir este vínculo.' };
  }
  const agora = new Date();
  await base.container.repositories.personFraternalRecord.update({
    ...registro,
    deletedAt: agora,
    updatedAt: agora,
    updatedBy: base.ctx.uid,
  });
  revalidar();
  return { error: null, success: 'Vínculo excluído.' };
}

/** Corrige só os cargos de um vínculo já guardado. */
export async function salvarCargosAction(
  _prev: PessoaActionState,
  formData: FormData,
): Promise<PessoaActionState> {
  const base = await contexto();
  const id = texto(formData, 'registroId');
  const registro = id ? await base.container.repositories.personFraternalRecord.findById(id) : null;
  if (!registro || registro.tenantId !== base.ctx.tenantId || registro.deletedAt) {
    return { error: 'Vínculo não encontrado.' };
  }
  if (!(await donoDoVinculo(base, registro.personKind, registro.personId))) {
    return { error: 'Você não pode editar este vínculo.' };
  }
  const cargos = (texto(formData, 'cargos') ?? '')
    .split(',')
    .map((c) => c.trim().slice(0, 120))
    .filter(Boolean)
    .slice(0, 30);
  await base.container.repositories.personFraternalRecord.update({
    ...registro,
    cargos,
    updatedAt: new Date(),
    updatedBy: base.ctx.uid,
  });
  revalidar();
  return { error: null, success: 'Cargos guardados.' };
}

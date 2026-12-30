'use server';

import { revalidatePath } from 'next/cache';
import { familyPersonSchema, familyRelationshipSchema } from '@vl6/shared';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import {
  uploadFamilyPersonPhoto,
  validatePhotoFile,
} from '@/lib/family-legacy/family-person-photo-upload';
import { findSpouseLink } from '@/lib/family-legacy/find-spouse-family-person';

export interface CunhadaActionState {
  error: string | null;
  success?: string | null;
}

function dataOuNull(valor: FormDataEntryValue | null): Date | null {
  if (typeof valor !== 'string' || !valor.trim()) return null;
  const data = new Date(`${valor.trim()}T12:00:00Z`);
  return Number.isNaN(data.getTime()) ? null : data;
}

/**
 * Seção Família do Editar perfil: guarda a cunhada (com foto) em Família e
 * Legado, sem duplicar dado. O nome e o nascimento continuam no cadastro do
 * Irmão (`Member.conjugeNome`, `conjugeDataNascimento`) e são espelhados no
 * `FamilyPerson` da cunhada; a foto existe só no `FamilyPerson`.
 *
 * Sem cunhada cadastrada em Família e Legado, nada é criado até o Irmão
 * escolher uma foto. Quem vê é decidido pelo Irmão na própria seção
 * ("Mostrar a cunhada, com foto, aos Irmãos"): marcado, o vínculo fica
 * "Irmãos autenticados" e aparece no perfil visto pelos Irmãos; desmarcado,
 * fica "Privado" (só o Irmão e a Administração). O padrão é desmarcado.
 */
export async function salvarCunhadaAction(
  _prev: CunhadaActionState,
  formData: FormData,
): Promise<CunhadaActionState> {
  const session = await requireSession();
  const container = createServerContainer();
  const tenantId = session.authContext.tenantId;

  // Com `alvoMemberId`, a Gestão põe a foto da cunhada no perfil do Irmão
  // (30/12/2026); a permissão é conferida aqui.
  const alvo = String(formData.get('alvoMemberId') ?? '').trim();
  if (alvo && !hasPermission(session.authContext, 'member:update')) {
    return { error: 'Só a Secretaria pode fazer isso.' };
  }
  const encontrado = alvo
    ? await container.repositories.member.findById(alvo)
    : ((await container.repositories.member.findByUserId(tenantId, session.user.id)) ??
      (await container.repositories.member.findByUserId(tenantId, session.authContext.uid)));
  const member = encontrado?.tenantId === tenantId ? encontrado : null;
  if (!member) return { error: 'Cadastro de Irmão não encontrado.' };

  const nome = String(formData.get('conjugeNome') ?? '').trim();
  const nascimento = dataOuNull(formData.get('conjugeDataNascimento'));
  const fotoRaw = formData.get('fotoCunhada');
  const foto = fotoRaw instanceof File && fotoRaw.size > 0 ? fotoRaw : null;

  if (foto) {
    const erroFoto = validatePhotoFile(foto);
    if (erroFoto) return { error: erroFoto };
  }

  const mostrarAosIrmaos = formData.get('mostrarCunhadaIrmaos') === 'on';
  const visibilidade = mostrarAosIrmaos ? 'members' : 'private';
  const vinculoAtual = await findSpouseLink(container, tenantId, member.id);
  const existente = vinculoAtual?.person ?? null;

  if (!existente) {
    if (!foto) return { error: null };
    if (nome.length < 3) return { error: 'Informe o nome da cunhada para guardar a foto.' };

    const dados = familyPersonSchema.safeParse({
      linkedMemberId: null,
      nomeCompleto: nome,
      fotoUrl: null,
      dataNascimento: nascimento,
      dataFalecimento: null,
      lifeStatus: 'living',
      cidade: null,
      estado: null,
      pais: null,
      biografia: null,
      menorDeIdade: false,
      fraternalLinkStatus: 'unknown',
      visibility: visibilidade,
      sourceKind: 'self_declaration',
      sourceDescription: null,
    });
    if (!dados.success) return { error: dados.error.issues[0]?.message ?? 'Dados inválidos.' };

    const criada = await container.useCases.createFamilyPerson.execute(
      session.authContext,
      member.id,
      dados.data,
    );
    if (!criada.ok) return { error: criada.error.message };

    const vinculo = familyRelationshipSchema.safeParse({
      fromKind: 'member',
      fromId: member.id,
      toKind: 'familyPerson',
      toId: criada.value.id,
      relationKind: 'spouse_of',
      parentRole: null,
      childRole: null,
      declaredLabel: null,
      visibility: visibilidade,
      sourceKind: 'self_declaration',
      sourceDescription: null,
    });
    if (!vinculo.success) return { error: vinculo.error.issues[0]?.message ?? 'Vínculo inválido.' };
    const relacao = await container.useCases.createFamilyRelationship.execute(
      session.authContext,
      member.id,
      vinculo.data,
    );
    if (!relacao.ok) return { error: relacao.error.message };

    const fotoUrl = await uploadFamilyPersonPhoto(foto, tenantId, criada.value.id);
    const comFoto = await container.useCases.updateFamilyPerson.execute(
      session.authContext,
      member.id,
      criada.value.id,
      { ...dados.data, fotoUrl },
    );
    if (!comFoto.ok) return { error: comFoto.error.message };
  } else {
    const fotoUrl = foto
      ? await uploadFamilyPersonPhoto(foto, tenantId, existente.id)
      : existente.fotoUrl;
    const dados = familyPersonSchema.safeParse({
      linkedMemberId: existente.linkedMemberId,
      nomeCompleto: nome.length >= 3 ? nome : existente.nomeCompleto,
      fotoUrl,
      dataNascimento: nascimento ?? existente.dataNascimento,
      dataFalecimento: existente.dataFalecimento,
      lifeStatus: existente.lifeStatus,
      cidade: existente.cidade,
      estado: existente.estado,
      pais: existente.pais,
      biografia: existente.biografia,
      menorDeIdade: existente.menorDeIdade,
      fraternalLinkStatus: existente.fraternalLinkStatus,
      visibility: visibilidade,
      sourceKind: existente.sourceKind,
      sourceDescription: existente.sourceDescription,
    });
    if (!dados.success) return { error: dados.error.issues[0]?.message ?? 'Dados inválidos.' };
    const atualizada = await container.useCases.updateFamilyPerson.execute(
      session.authContext,
      member.id,
      existente.id,
      dados.data,
    );
    if (!atualizada.ok) return { error: atualizada.error.message };

    const relacao = vinculoAtual?.relation;
    if (relacao && relacao.visibility !== visibilidade) {
      await container.repositories.familyRelationship.update({
        ...relacao,
        visibility: visibilidade,
        updatedAt: new Date(),
        updatedBy: session.authContext.uid,
      });
    }
  }

  revalidatePath('/admin/novo/teste-irmao/editar-perfil');
  revalidatePath('/admin/novo/teste-irmao/meu-perfil');
  revalidatePath('/irmaos/meu-espaco');
  revalidatePath('/admin/novo/teste-irmao/comunidade/[memberId]', 'page');
  return { error: null, success: foto ? 'Foto da cunhada guardada.' : null };
}

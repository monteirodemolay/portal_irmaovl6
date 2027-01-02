'use server';

import { revalidatePath } from 'next/cache';
import {
  FRATERNAL_AFFILIATION_KINDS,
  familyPersonSchema,
  familyRelationshipSchema,
  personFraternalRecordSchema,
  type FamilyPersonRefKind,
  type FraternalAffiliationKind,
} from '@vl6/shared';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import {
  uploadFamilyPersonPhoto,
  validatePhotoFile,
} from '@/lib/family-legacy/family-person-photo-upload';
import { irmaoAAvisarDoLaco } from '@/modules/notification/lib/regras-de-aviso';
import {
  DIRECT_LINK_KINDS,
  LEGADO_QUEM_E,
  resolveRelationEndpoints,
  sexoDoVinculo,
  vinculoSoEntreIrmaos,
  type DirectLinkKind,
} from '../lib/family-display-groups';

/**
 * Legado da família no Editar perfil do Portal (desenho aprovado por Luís em
 * 21/12/2026). Regras dos laços entre Irmãos: valem na hora como
 * "informado"; o Irmão citado recebe aviso no sino e pode confirmar ou
 * excluir; quem cadastrou também exclui; laço excluído pelo citado não volta
 * sem a Secretaria (ver `SoftDeleteFamilyRelationshipUseCase`).
 */

export interface LegadoActionState {
  error: string | null;
  ok?: boolean;
}

export interface PessoaEncontradaLegado {
  kind: FamilyPersonRefKind;
  id: string;
  nomeCompleto: string;
  /** "Aprendiz · Verdadeira Luz nº 06" ou "nascido em 1931, cadastrado por Paulo". */
  detalhe: string | null;
  fotoUrl: string | null;
}

const EDITAR_PERFIL_PATHS = [
  '/admin/novo/teste-irmao/editar-perfil',
  '/admin/novo/teste-irmao/meu-perfil',
  '/admin/novo/teste-irmao/legado',
];

function revalidarLegado() {
  for (const path of EDITAR_PERFIL_PATHS) revalidatePath(path);
  revalidatePath('/admin/novo/teste-irmao/comunidade/[memberId]', 'page');
  revalidatePath('/admin/novo/teste-irmao/arvore/[memberId]', 'page');
  revalidatePath('/admin/novo/teste-irmao/comunidade/pessoa/[personId]', 'page');
}

function texto(formData: FormData, nome: string): string | null {
  const valor = formData.get(nome);
  return typeof valor === 'string' && valor.trim() ? valor.trim() : null;
}

function parseRef(raw: string | null): { kind: FamilyPersonRefKind; id: string } | null {
  if (!raw || !raw.includes('|')) return null;
  const [kind, id] = raw.split('|');
  if ((kind !== 'member' && kind !== 'familyPerson') || !id) return null;
  return { kind, id };
}

async function irmaoDaSessao() {
  const session = await requireSession();
  const container = createServerContainer();
  const member = await container.repositories.member.findByUserId(
    session.authContext.tenantId,
    session.user.id,
  );
  return { session, container, member };
}

/**
 * De quem é o perfil que está sendo editado: o próprio Irmão ou, com
 * `alvoMemberId` no formulário, o Irmão escolhido pela Gestão. O servidor
 * confere `member:update` aqui, nunca pela tela.
 */
async function titularDoFormulario(formData: FormData) {
  const base = await irmaoDaSessao();
  const alvo = texto(formData, 'alvoMemberId');
  if (!alvo || alvo === base.member?.id) return { ...base, pelaSecretaria: false };
  if (!hasPermission(base.session.authContext, 'member:update')) {
    return { ...base, member: null, pelaSecretaria: false };
  }
  const titular = await base.container.repositories.member.findById(alvo);
  const valido = titular && titular.tenantId === base.session.authContext.tenantId;
  return { ...base, member: valido ? titular : null, pelaSecretaria: true };
}

const GRAU_LABEL: Record<string, string> = {
  aprendiz: 'Aprendiz',
  companheiro: 'Companheiro',
  mestre: 'Mestre',
};

/** Busca por nome entre Irmãos e familiares já cadastrados (evita duplicar a mesma pessoa). */
export async function buscarPessoasLegadoAction(nome: string): Promise<PessoaEncontradaLegado[]> {
  if (nome.trim().length < 3) return [];
  const { session, container, member } = await irmaoDaSessao();
  const candidatos = await container.useCases.searchFamilyPersonCandidates.execute(
    session.authContext,
    nome,
  );
  const resultado: PessoaEncontradaLegado[] = [];
  for (const candidato of candidatos.slice(0, 8)) {
    if (candidato.kind === 'member') {
      const membro = await container.repositories.member.findById(candidato.id);
      if (!membro || membro.tenantId !== session.authContext.tenantId) continue;
      resultado.push({
        kind: 'member',
        id: membro.id,
        nomeCompleto: membro.nomeCompleto,
        fotoUrl: membro.fotoUrl ?? null,
        detalhe: [GRAU_LABEL[membro.grau as string] ?? null, 'Irmão da Loja']
          .filter(Boolean)
          .join(' · '),
      });
    } else {
      const pessoa = await container.repositories.familyPerson.findById(candidato.id);
      if (!pessoa || pessoa.tenantId !== session.authContext.tenantId || pessoa.deletedAt) continue;
      const gestor = await container.repositories.member.findById(pessoa.managedByMemberId);
      const ano = pessoa.dataNascimento ? new Date(pessoa.dataNascimento).getUTCFullYear() : null;
      const familia = { id: gestor?.id ?? '', nome: gestor?.nomeCompleto.split(/\s+/)[0] };
      // Foto só do que já é visível aos Irmãos ou que a própria pessoa cadastrou.
      const podeVerFoto =
        familia.id === member?.id ||
        hasPermission(session.authContext, 'member:update') ||
        (!pessoa.menorDeIdade && ['members', 'archive'].includes(pessoa.visibility));
      resultado.push({
        kind: 'familyPerson',
        id: pessoa.id,
        nomeCompleto: pessoa.nomeCompleto,
        fotoUrl: podeVerFoto ? pessoa.fotoUrl : null,
        detalhe: [
          ano ? `nascido(a) em ${ano}` : null,
          gestor ? `cadastrado(a) por ${familia.nome}` : null,
        ]
          .filter(Boolean)
          .join(', '),
      });
    }
  }
  return resultado;
}

/** Converte a escolha "Vínculo maçônico" do formulário no que o cadastro guarda. */
function lerVinculoFraterno(valor: string | null): {
  fraternalLinkStatus: 'none' | 'unknown' | 'has_affiliation';
  affiliationKind: FraternalAffiliationKind | null;
} {
  if (valor && (FRATERNAL_AFFILIATION_KINDS as readonly string[]).includes(valor)) {
    return {
      fraternalLinkStatus: 'has_affiliation',
      affiliationKind: valor as FraternalAffiliationKind,
    };
  }
  if (valor === 'none') return { fraternalLinkStatus: 'none', affiliationKind: null };
  return { fraternalLinkStatus: 'unknown', affiliationKind: null };
}

/**
 * "Confirmo" da segunda confirmação: grava a pessoa (quando é de fora e ainda
 * não existe), o vínculo maçônico dela e o laço, e avisa o Irmão citado.
 */
export async function salvarParenteAction(
  _prev: LegadoActionState,
  formData: FormData,
): Promise<LegadoActionState> {
  const { session, container, member, pelaSecretaria } = await titularDoFormulario(formData);
  if (!member) return { error: 'Cadastro de Irmão não encontrado.' };

  const linkKindRaw = texto(formData, 'linkKind');
  if (!linkKindRaw || !DIRECT_LINK_KINDS.includes(linkKindRaw as DirectLinkKind)) {
    return { error: 'Escolha quem é essa pessoa.' };
  }
  const linkKind = linkKindRaw as DirectLinkKind;
  const anchor = parseRef(texto(formData, 'anchorRef')) ?? {
    kind: 'member' as const,
    id: member.id,
  };
  if (vinculoSoEntreIrmaos(linkKind) && anchor.kind !== 'member') {
    return { error: 'Padrinho e afilhado são sempre seus, entre Irmãos da Loja.' };
  }
  const visibilidade = texto(formData, 'visibilidade') === 'private' ? 'private' : 'members';

  let personRef: { kind: FamilyPersonRefKind; id: string };
  const existente = parseRef(texto(formData, 'existingRef'));
  if (existente) {
    personRef = existente;
    if (existente.kind === 'member' && existente.id === member.id) {
      return { error: 'O laço precisa ser com outra pessoa.' };
    }
  } else {
    if (vinculoSoEntreIrmaos(linkKind)) {
      return { error: 'Busque o padrinho ou o afilhado entre os Irmãos da Loja.' };
    }
    const vinculo = lerVinculoFraterno(texto(formData, 'vinculoFraterno'));
    const sexoForm = texto(formData, 'sexo');
    const sexo =
      sexoDoVinculo(linkKind) ??
      (sexoForm === 'masculino' || sexoForm === 'feminino' ? sexoForm : null);
    const falecimento = texto(formData, 'dataFalecimento');
    const parsed = familyPersonSchema.safeParse({
      linkedMemberId: null,
      nomeCompleto: texto(formData, 'nomeCompleto'),
      fotoUrl: null,
      dataNascimento: texto(formData, 'dataNascimento'),
      dataFalecimento: falecimento,
      lifeStatus: falecimento ? 'deceased' : 'living',
      cidade: texto(formData, 'cidade'),
      estado: null,
      pais: null,
      biografia: null,
      menorDeIdade: false,
      sexo,
      fraternalLinkStatus: vinculo.fraternalLinkStatus,
      visibility: visibilidade,
      sourceKind: pelaSecretaria ? 'lodge_record' : 'self_declaration',
      sourceDescription: null,
    });
    if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Confira os dados.' };

    const criada = await container.useCases.createFamilyPerson.execute(
      session.authContext,
      member.id,
      parsed.data,
    );
    if (!criada.ok) return { error: criada.error.message };
    personRef = { kind: 'familyPerson', id: criada.value.id };

    const foto = formData.get('foto');
    if (foto instanceof File && foto.size > 0) {
      const erroFoto = validatePhotoFile(foto);
      if (erroFoto) return { error: erroFoto };
      const fotoUrl = await uploadFamilyPersonPhoto(
        foto,
        session.authContext.tenantId,
        criada.value.id,
      );
      const atualizada = await container.useCases.updateFamilyPerson.execute(
        session.authContext,
        member.id,
        criada.value.id,
        { ...parsed.data, fotoUrl },
      );
      if (!atualizada.ok) return { error: atualizada.error.message };
    }

    if (vinculo.affiliationKind) {
      const registro = personFraternalRecordSchema.safeParse({
        personKind: 'familyPerson',
        personId: criada.value.id,
        affiliationKind: vinculo.affiliationKind,
        organizacaoNome: null,
        unidadeTipo: vinculo.affiliationKind === 'mason' ? 'lodge' : 'other',
        unidadeNome: texto(formData, 'unidadeNome'),
        unidadeNumero: texto(formData, 'unidadeNumero'),
        cidade: null,
        estado: null,
        pais: null,
        potencia: texto(formData, 'potencia'),
        rito: null,
        dataIniciacao: null,
        dataElevacao: null,
        dataExaltacao: null,
        grau: texto(formData, 'grau'),
        cargos: [],
        titulos: [],
        passouAoOrienteEternoEm: falecimento,
        resumoLegado: null,
        visibility: visibilidade,
        sourceKind: 'family_report',
        sourceDescription: null,
        reviewStatus: 'draft',
      });
      if (registro.success) {
        await container.useCases.createPersonFraternalRecord
          .execute(session.authContext, member.id, registro.data)
          .catch((error: unknown) => console.error('[Legado] vínculo maçônico', error));
      }
    }
  }

  if (vinculoSoEntreIrmaos(linkKind) && personRef.kind !== 'member') {
    return { error: 'Padrinho e afilhado precisam ser Irmãos da Loja.' };
  }

  const pontas = resolveRelationEndpoints(linkKind, anchor, personRef);
  const declaredLabel = linkKind === 'outro' ? texto(formData, 'declaredLabel') : null;
  if (linkKind === 'outro' && !declaredLabel) return { error: 'Escreva qual é o parentesco.' };

  const laco = familyRelationshipSchema.safeParse({
    ...pontas,
    declaredLabel,
    visibility: visibilidade,
    sourceKind: pelaSecretaria ? 'lodge_record' : 'self_declaration',
    sourceDescription: null,
  });
  if (!laco.success) return { error: laco.error.issues[0]?.message ?? 'Laço inválido.' };

  const criado = await container.useCases.createFamilyRelationship.execute(
    session.authContext,
    member.id,
    laco.data,
  );
  if (!criado.ok) return { error: criado.error.message };

  if (personRef.kind === 'familyPerson') {
    // Cunhada ou filho: o nome e o aniversário do cadastro do Irmão acompanham a ficha.
    await container.useCases.sincronizarFamiliaDoIrmao.execute(session.authContext, {
      memberId: member.id,
      vale: 'ficha',
      personId: personRef.id,
    });
  }

  const avisar = irmaoAAvisarDoLaco({
    ...criado.value,
    quemCadastrouMemberId: member.id,
  });
  if (avisar) {
    try {
      const citado = await container.repositories.member.findById(avisar);
      if (citado?.userId) {
        const rotulo =
          LEGADO_QUEM_E.find((o) => o.value === linkKind)?.label.toLowerCase() ?? 'parente';
        await container.useCases.notifyRecipient.execute({
          tenantId: session.authContext.tenantId,
          destinatarioId: citado.userId,
          tipo: 'system',
          titulo: 'Laço no Legado da família',
          mensagem: `${member.nomeCompleto}${pelaSecretaria ? ' (pela Secretaria)' : ''} registrou você como ${rotulo} dele no Legado da família. Confirme ou exclua no Meu perfil.`,
          link: '/portal/meu-perfil?editar=familia',
          priority: 'normal',
        });
      }
    } catch (error) {
      console.error('[Legado] aviso ao Irmão citado', error);
    }
  }

  revalidarLegado();
  return { error: null, ok: true };
}

export async function confirmarLacoAction(
  _prev: LegadoActionState,
  formData: FormData,
): Promise<LegadoActionState> {
  const { session, container, member } = await irmaoDaSessao();
  if (!member) return { error: 'Cadastro de Irmão não encontrado.' };
  const id = texto(formData, 'relationshipId');
  if (!id) return { error: 'Laço inválido.' };
  const result = await container.useCases.confirmFamilyRelationship.execute(
    session.authContext,
    member.id,
    id,
    null,
  );
  if (!result.ok) return { error: result.error.message };
  revalidarLegado();
  return { error: null, ok: true };
}

export async function excluirLacoAction(
  _prev: LegadoActionState,
  formData: FormData,
): Promise<LegadoActionState> {
  const { session, container, member } = await irmaoDaSessao();
  if (!member) return { error: 'Cadastro de Irmão não encontrado.' };
  const id = texto(formData, 'relationshipId');
  if (!id) return { error: 'Laço inválido.' };
  const result = await container.useCases.softDeleteFamilyRelationship.execute(
    session.authContext,
    member.id,
    id,
  );
  if (!result.ok) return { error: result.error.message };
  revalidarLegado();
  return { error: null, ok: true };
}

/**
 * Secretaria (Gestão, `member:update`): remove qualquer laço do Legado, até
 * um excluído pelo outro Irmão, o que libera um novo cadastro. A remoção
 * fica na Auditoria (repositório com `withAudit`).
 */
export async function excluirLacoSecretariaAction(
  _prev: LegadoActionState,
  formData: FormData,
): Promise<LegadoActionState> {
  const session = await requireSession();
  if (!hasPermission(session.authContext, 'member:update')) {
    return { error: 'Só a Secretaria pode fazer isso.' };
  }
  const id = texto(formData, 'relationshipId');
  if (!id) return { error: 'Laço inválido.' };
  const container = createServerContainer();
  const result = await container.useCases.softDeleteFamilyRelationship.execute(
    session.authContext,
    null,
    id,
    { asSecretaria: true },
  );
  if (!result.ok) return { error: result.error.message };
  revalidarLegado();
  return { error: null, ok: true };
}

'use server';

import { hasPermission } from '@vl6/domain';

import { revalidatePath } from 'next/cache';
import * as Sentry from '@sentry/nextjs';
import {
  errorToLogContext,
  logger,
  memberSelfEditSchema,
  normalizeConjugeFields,
  type MemberSelfEditValues,
} from '@vl6/shared';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { invalidarSitePublico } from '@/lib/public-site/invalidar-site-publico';
import {
  apagarFotoPerfilAnterior,
  uploadMemberPhoto,
  validatePhotoFile,
} from '@/lib/membership/member-photo-upload';
import { resolveProfissaoFromFormData } from '@/lib/membership/professions';
import type { ProfileFieldActionState } from '@/modules/membership/components/profile-fields/action-state';

export interface SelfProfileActionState {
  error: string | null;
  success?: string | null;
}

/**
 * Cada card do "Meu Espaço" edita só um subconjunto dos campos de
 * autoatendimento — `formData.has(key)` distingue "não faz parte deste
 * card" (mantém o valor atual) de "presente e limpo pelo usuário" (grava
 * vazio/null), mesma técnica de `central-actions.ts`.
 */
function textOrCurrent(formData: FormData, key: string, current: string | null): string | null {
  if (!formData.has(key)) return current;
  const value = formData.get(key);
  return typeof value === 'string' && value.trim() ? value : null;
}

function numberOrCurrent(formData: FormData, key: string, current: number | null): number | null {
  if (!formData.has(key)) return current;
  const value = formData.get(key);
  return typeof value === 'string' && value.trim() ? Number(value) : null;
}

function jsonArrayOrCurrent<T>(formData: FormData, key: string, current: T[]): T[] {
  if (!formData.has(key)) return current;
  const raw = formData.get(key);
  if (typeof raw !== 'string' || !raw.trim()) return [];
  try {
    return JSON.parse(raw) as T[];
  } catch {
    return current;
  }
}

export async function updateMyProfileAction(
  _prevState: SelfProfileActionState,
  formData: FormData,
): Promise<SelfProfileActionState> {
  const session = await requireSession();
  const container = createServerContainer();

  const member = await container.repositories.member.findByUserId(
    session.authContext.tenantId,
    session.user.id,
  );
  if (!member) return { error: 'Cadastro de Irmão não encontrado.' };

  const profissao = formData.has('profissao')
    ? resolveProfissaoFromFormData(formData)
    : member.profissao;

  const endereco = formData.has('cep')
    ? {
        logradouro: formData.get('logradouro') ?? '',
        numero: formData.get('enderecoNumero') ?? '',
        bairro: formData.get('bairro') ?? '',
        cidade: formData.get('cidade') ?? '',
        estado: formData.get('estado') ?? '',
        pais: formData.get('pais') || 'Brasil',
        cep: formData.get('cep'),
      }
    : member.endereco;

  let input: MemberSelfEditValues;
  try {
    input = normalizeConjugeFields(
      memberSelfEditSchema.parse({
        telefone: textOrCurrent(formData, 'telefone', member.telefone),
        whatsapp: textOrCurrent(formData, 'whatsapp', member.whatsapp),
        endereco,
        profissao,
        empresa: member.empresa,
        situacaoProfissional: formData.has('situacaoProfissional')
          ? formData.get('situacaoProfissional') || null
          : (member.situacaoProfissional ?? null),
        estadoCivil: formData.has('estadoCivil')
          ? formData.get('estadoCivil') || null
          : member.estadoCivil,
        conjugeNome: formData.has('conjugeNome')
          ? textOrCurrent(formData, 'conjugeNome', member.conjugeNome)
          : member.conjugeNome,
        conjugeDataNascimento: formData.has('conjugeDataNascimento')
          ? formData.get('conjugeDataNascimento') || null
          : member.conjugeDataNascimento,
        conjugeAniversarioDia: numberOrCurrent(
          formData,
          'conjugeAniversarioDia',
          member.conjugeAniversarioDia,
        ),
        conjugeAniversarioMes: numberOrCurrent(
          formData,
          'conjugeAniversarioMes',
          member.conjugeAniversarioMes,
        ),
        dataCasamento: formData.has('dataCasamento')
          ? formData.get('dataCasamento') || null
          : (member.dataCasamento ?? null),
        // Escolha única de quem vê a família (20/12/2026). O marcador
        // garante que a caixa desmarcada grave "não".
        familiaVisivelIrmaos: formData.has('familiaVisivel.__present')
          ? formData.get('mostrarFamiliaIrmaos') === 'on'
          : (member.familiaVisivelIrmaos ?? null),
        conjugeWhatsapp: formData.has('conjugeWhatsapp')
          ? textOrCurrent(formData, 'conjugeWhatsapp', member.conjugeWhatsapp ?? null)
          : (member.conjugeWhatsapp ?? null),
        // WhatsApp de cada filho (opcional, 19/12/2026): campos
        // `filhoWhatsapp_<id>` do Editar perfil, só para a Loja enviar os
        // parabéns no aniversário.
        filhos: jsonArrayOrCurrent(formData, 'filhos', member.filhos).map((filho) => {
          const chave = `filhoWhatsapp_${filho.id}`;
          const chaveSexo = `filhoSexo_${filho.id}`;
          let atualizado = filho;
          if (formData.has(chave)) {
            const valor = String(formData.get(chave) ?? '').trim();
            atualizado = { ...atualizado, whatsapp: valor || null };
          }
          if (formData.has(chaveSexo)) {
            const sexo = String(formData.get(chaveSexo) ?? '');
            atualizado = { ...atualizado, sexo: sexo === 'M' || sexo === 'F' ? sexo : null };
          }
          return atualizado;
        }),
      }),
    );
  } catch {
    return { error: 'Dados inválidos.' };
  }

  const result = await container.useCases.updateMyProfile.execute(session.authContext, input);
  if (!result.ok) {
    return { error: result.error.message };
  }

  // A ficha em Família e Legado e a Fraternidade acompanham o cadastro.
  if (formData.has('conjugeNome') || formData.has('filhos')) {
    await container.useCases.sincronizarFamiliaDoIrmao.execute(session.authContext, {
      memberId: member.id,
      vale: 'cadastro',
    });
  }

  revalidatePath('/irmaos', 'layout');
  revalidatePath('/admin/novo/teste-irmao', 'layout');
  return { error: null, success: 'Alterações salvas com sucesso.' };
}

/**
 * Autoatendimento — o próprio Irmão troca a foto de perfil a partir do "Meu
 * Espaço". Mesma validação/upload de `updateMemberIdentityAction` (edição
 * administrativa), mas resolve o Member pelo `uid` da sessão em vez de
 * receber um `memberId` — padrão de "ação pessoal" já usado por
 * `updateMyProfileAction` acima: sem `requirePermission`, o critério é ser
 * dono do registro.
 */
export async function updateMyPhotoAction(
  _prevState: ProfileFieldActionState,
  formData: FormData,
): Promise<ProfileFieldActionState> {
  const session = await requireSession();
  const container = createServerContainer();

  const member = await container.repositories.member.findByUserId(
    session.authContext.tenantId,
    session.user.id,
  );
  if (!member) return { error: 'Cadastro de Irmão não encontrado.' };

  const file = formData.get('foto');
  if (!(file instanceof File) || file.size === 0) {
    return { error: 'Selecione uma foto para enviar.' };
  }
  const photoError = validatePhotoFile(file);
  if (photoError) return { error: photoError };

  let fotoUrl: string;
  try {
    fotoUrl = await uploadMemberPhoto(
      file,
      session.authContext.tenantId,
      member.id,
      member.nomeCompleto,
    );
  } catch (error) {
    logger.error('Falha ao enviar foto do Irmão (autoatendimento) para o storage', {
      route: 'updateMyPhotoAction',
      memberId: member.id,
      ...errorToLogContext(error),
    });
    Sentry.captureException(error, { tags: { route: 'updateMyPhotoAction:foto' } });
    return { error: 'Não foi possível enviar a foto. Tente novamente em instantes.' };
  }

  const result = await container.useCases.updateMyPhoto.execute(session.authContext, fotoUrl);
  if (!result.ok) {
    return { error: result.error.message };
  }

  // Cadastro já aponta para a nova: só agora a foto de perfil anterior
  // vai para a lixeira do Wix. Acervo histórico não é tocado.
  await apagarFotoPerfilAnterior(member.fotoUrl, fotoUrl, {
    memberId: member.id,
    nomeIrmao: member.nomeCompleto,
  });

  // A foto aparece nas Gestões e Comissões do Site: sem isto, a página
  // pública seguia até 6 horas com a foto que acabou de sair do Wix.
  invalidarSitePublico('gestoes', 'biografias');
  revalidatePath('/irmaos', 'layout');
  revalidatePath('/admin/novo/teste-irmao', 'layout');
  return { error: null, success: 'Alterações salvas com sucesso.' };
}

/**
 * Editar Perfil (clone Portal do Irmão, aprovado por Luís em 17/12/2026):
 * todos os dados do próprio Irmão editáveis por ele, salvar por seção.
 * Grau simbólico continua colocado pela Loja. Grau filosófico REAA só
 * Mestre Maçom seleciona, opcional, lista fechada 4º ao 33º, validado
 * aqui no servidor. Histórico de alterações fica na auditoria existente
 * (repositório com withAudit), visível só para a Administração.
 */
function dataOuNull(formData: FormData, key: string, current: Date | null): Date | null {
  if (!formData.has(key)) return current;
  const raw = String(formData.get(key) ?? '').trim();
  if (!raw) return null;
  const parsed = new Date(`${raw}T12:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? current : parsed;
}

export async function updateMyIdentityAction(
  _prevState: SelfProfileActionState,
  formData: FormData,
): Promise<SelfProfileActionState> {
  const session = await requireSession();
  const container = createServerContainer();
  let member = await container.repositories.member.findByUserId(
    session.authContext.tenantId,
    session.user.id,
  );
  if (!member) return { error: 'Cadastro de Irmão não encontrado.' };

  const dataNascimento = dataOuNull(formData, 'dataNascimento', member.dataNascimento);
  const podeDatasMaconicas = hasPermission(session.authContext, 'member:update');
  const nome = textOrCurrent(formData, 'nomeCompleto', member.nomeCompleto);
  if (!nome) return { error: 'Nome completo é obrigatório.' };

  // O grau mora nas jornadas filosóficas (documento 41), não no cadastro.
  if (formData.has('grauFilosofico')) {
    const escolhido = String(formData.get('grauFilosofico') ?? '').trim();
    const resultado = await container.useCases.definirGrauInformado.execute(session.authContext, {
      memberId: member.id,
      grau: escolhido ? Number(escolhido) : null,
      mostrar: formData.get('mostrarGrauFilosofico') === 'on',
    });
    if (!resultado.ok) return { error: resultado.error.message };
    member = (await container.repositories.member.findById(member.id)) ?? member;
  }

  await container.repositories.member.update({
    ...member,
    nomeCompleto: nome,
    email: textOrCurrent(formData, 'email', member.email),
    dataNascimento,
    // Uma fonte só: com a data completa, dia e mês do aniversário seguem ela.
    aniversarioDia: dataNascimento ? dataNascimento.getUTCDate() : (member.aniversarioDia ?? null),
    aniversarioMes: dataNascimento
      ? dataNascimento.getUTCMonth() + 1
      : (member.aniversarioMes ?? null),
    // Datas maçônicas travadas para o próprio Irmão (decisão de Luís,
    // 19/12/2026): só quem altera cadastros (Secretário, Administração).
    dataIniciacao: podeDatasMaconicas
      ? dataOuNull(formData, 'dataIniciacao', member.dataIniciacao)
      : member.dataIniciacao,
    dataElevacao: podeDatasMaconicas
      ? dataOuNull(formData, 'dataElevacao', member.dataElevacao)
      : member.dataElevacao,
    dataExaltacao: podeDatasMaconicas
      ? dataOuNull(formData, 'dataExaltacao', member.dataExaltacao)
      : member.dataExaltacao,
    autorizaDivulgacaoExterna: formData.has('autorizaDivulgacaoExterna')
      ? formData.get('autorizaDivulgacaoExterna') === 'on'
      : member.autorizaDivulgacaoExterna,
    updatedAt: new Date(),
    updatedBy: session.authContext.uid,
  });
  if (nome !== member.nomeCompleto) invalidarSitePublico('gestoes', 'biografias');
  revalidatePath('/admin/novo/teste-irmao', 'layout');
  revalidatePath('/irmaos', 'layout');
  return { error: null, success: 'Alterações salvas com sucesso.' };
}

export async function updateMyPhotoAdjustmentAction(
  _prevState: SelfProfileActionState,
  formData: FormData,
): Promise<SelfProfileActionState> {
  const session = await requireSession();
  const container = createServerContainer();
  const member = await container.repositories.member.findByUserId(
    session.authContext.tenantId,
    session.user.id,
  );
  if (!member) return { error: 'Cadastro de Irmão não encontrado.' };
  const clamp = (value: number, min: number, max: number) =>
    Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;
  const fotoAjuste = {
    zoom: clamp(Number(formData.get('zoom')), 1, 3),
    x: clamp(Number(formData.get('x')), 0, 100),
    y: clamp(Number(formData.get('y')), 0, 100),
  };
  await container.repositories.member.update({
    ...member,
    fotoAjuste,
    updatedAt: new Date(),
    updatedBy: session.authContext.uid,
  });
  invalidarSitePublico('gestoes');
  revalidatePath('/admin/novo/teste-irmao', 'layout');
  return { error: null, success: 'Foto ajustada com sucesso.' };
}

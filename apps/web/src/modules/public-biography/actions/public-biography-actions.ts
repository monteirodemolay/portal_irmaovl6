'use server';

import { revalidatePath } from 'next/cache';
import { createServerContainer } from '@vl6/infra';
import type { PublicBiographyInput } from '@vl6/domain';
import { requireSession } from '@/lib/auth/require-session';
import { invalidarSitePublico } from '@/lib/public-site/invalidar-site-publico';

export interface PublicBiographyActionState {
  error: string | null;
  success?: string;
}

export interface FamilyLinkActionState {
  error: string | null;
  url?: string;
}

const VISIBILIDADE = ['datas', 'loja', 'maconica', 'vida', 'palavras', 'familia'] as const;

function text(formData: FormData, nome: string): string | null {
  const value = formData.get(nome);
  return typeof value === 'string' ? value : null;
}

function inputFrom(formData: FormData): PublicBiographyInput {
  const mostrar: Record<string, boolean> = {};
  for (const chave of VISIBILIDADE) mostrar[chave] = formData.get(`mostrar_${chave}`) === 'on';
  return {
    mostrar,
    cidadeNatal: text(formData, 'cidadeNatal'),
    lemaGestao: text(formData, 'lemaGestao'),
    marcoGestao: text(formData, 'marcoGestao'),
    realizacoes: text(formData, 'realizacoes'),
    servicosComunidade: text(formData, 'servicosComunidade'),
    obras: text(formData, 'obras'),
    quemSou: text(formData, 'quemSou'),
    gestaoDeixou: text(formData, 'gestaoDeixou'),
    palavraFutura: text(formData, 'palavraFutura'),
    memoria: {
      texto: text(formData, 'memoriaTexto'),
      frase: text(formData, 'memoriaFrase'),
      autorNome: text(formData, 'memoriaAutor'),
      parentesco: text(formData, 'memoriaParentesco'),
      nomesFamiliares: text(formData, 'memoriaNomes'),
    },
    fontes: text(formData, 'fontes'),
    publicar: formData.get('publicar') === '1',
  };
}

function depoisDeSalvar(publicar: boolean): PublicBiographyActionState {
  invalidarSitePublico('biografias');
  revalidatePath('/inicio/ex-veneraveis', 'layout');
  revalidatePath('/inicio/gestoes');
  return {
    error: null,
    success: publicar
      ? 'Biografia salva e publicada no site. A mudança ficou registrada na Auditoria.'
      : 'Rascunho salvo. Ele não aparece no site até você publicar.',
  };
}

/** Editar perfil: o próprio Mestre Instalado vivo publica sem aprovação. */
export async function saveMyPublicBiographyAction(
  _: PublicBiographyActionState,
  formData: FormData,
): Promise<PublicBiographyActionState> {
  const session = await requireSession();
  const c = createServerContainer();
  const input = inputFrom(formData);
  try {
    const result = await c.useCases.savePublicBiography.execute(session.authContext, input, {
      modo: 'irmao',
    });
    if (!result.ok) return { error: result.error.message };
    return depoisDeSalvar(input.publicar);
  } catch {
    return { error: 'Não foi possível salvar a biografia agora.' };
  }
}

/** Ficha única: a Administração (ou o Venerável) escreve ou corrige a de qualquer Irmão. */
export async function saveMemberPublicBiographyAction(
  memberId: string,
  _: PublicBiographyActionState,
  formData: FormData,
): Promise<PublicBiographyActionState> {
  const session = await requireSession();
  const c = createServerContainer();
  const input = inputFrom(formData);
  try {
    const result = await c.useCases.savePublicBiography.execute(session.authContext, input, {
      modo: 'administracao',
      memberId,
    });
    if (!result.ok) return { error: result.error.message };
    revalidatePath('/admin/pessoas/biografias');
    return depoisDeSalvar(input.publicar);
  } catch {
    return { error: 'Você não tem permissão para editar esta biografia.' };
  }
}

/** O link da família é público: sempre no endereço do Site. */
const SITE_PUBLICO = 'https://www.vl6.com.br';

/** Gera o link individual que a Administração manda à família pelo WhatsApp. */
export async function createFamilyLinkAction(
  memberId: string,
  _: FamilyLinkActionState,
): Promise<FamilyLinkActionState> {
  const session = await requireSession();
  const c = createServerContainer();
  try {
    const result = await c.useCases.createBiographyFamilyLink.execute(
      session.authContext,
      memberId,
    );
    if (!result.ok) return { error: result.error.message };
    revalidatePath('/admin/pessoas/biografias');
    revalidatePath(`/admin/pessoas/irmaos/${memberId}`);
    return { error: null, url: `${SITE_PUBLICO}/ex-veneraveis/memoria/${result.value.token}` };
  } catch {
    return { error: 'Você não tem permissão para gerar o link da família.' };
  }
}

/** Aprovar, recusar ou cancelar o texto/link da família. */
export async function reviewFamilySubmissionAction(
  submissionId: string,
  decisao: 'aprovar' | 'recusar' | 'cancelar',
  _: PublicBiographyActionState,
): Promise<PublicBiographyActionState> {
  const session = await requireSession();
  const c = createServerContainer();
  try {
    const result = await c.useCases.reviewBiographyFamilySubmission.execute(
      session.authContext,
      submissionId,
      decisao,
    );
    if (!result.ok) return { error: result.error.message };
    revalidatePath('/admin/pessoas/biografias');
    revalidatePath(`/admin/pessoas/irmaos/${result.value.memberId}`);
    if (decisao === 'aprovar') {
      depoisDeSalvar(true);
      return { error: null, success: 'Memória aprovada e publicada no site.' };
    }
    return {
      error: null,
      success: decisao === 'recusar' ? 'Texto recusado. Nada foi publicado.' : 'Link cancelado.',
    };
  } catch {
    return { error: 'Você não tem permissão para revisar este texto.' };
  }
}

/** Formulário público da família, aberto pelo link, sem login. */
export async function submitFamilyFormAction(
  token: string,
  _: PublicBiographyActionState,
  formData: FormData,
): Promise<PublicBiographyActionState> {
  const c = createServerContainer();
  try {
    const result = await c.useCases.submitBiographyFamilyForm.execute(token, {
      autorNome: text(formData, 'autorNome') ?? '',
      parentesco: text(formData, 'parentesco') ?? '',
      texto: text(formData, 'texto') ?? '',
      frase: text(formData, 'frase'),
      nomesFamiliares: text(formData, 'nomesFamiliares'),
      mostrarNomes: formData.get('mostrarNomes') === 'on',
    });
    if (!result.ok) return { error: result.error.message };
    return {
      error: null,
      success:
        'Recebemos a memória. A Loja vai ler e aprovar antes de aparecer no site. Até lá, você pode corrigir por este mesmo link.',
    };
  } catch {
    return { error: 'Não foi possível enviar agora. Tente de novo em alguns minutos.' };
  }
}

/** Cria o cadastro só com o nome para quem teve Gestão e ainda não tem cadastro. */
export async function createHistoricalVenerablesAction(
  _: PublicBiographyActionState,
): Promise<PublicBiographyActionState> {
  const session = await requireSession();
  const c = createServerContainer();
  try {
    const result = await c.useCases.createHistoricalVenerableMembers.execute(session.authContext);
    if (!result.ok) return { error: result.error.message };
    revalidatePath('/admin/pessoas/biografias');
    revalidatePath('/admin/pessoas/irmaos');
    const n = result.value.criados.length;
    return {
      error: null,
      success:
        n === 0
          ? 'Nenhum cadastro novo: todos já tinham cadastro ou estão em "nome parecido".'
          : `${n} ${n === 1 ? 'cadastro criado' : 'cadastros criados'}: ${result.value.criados.join(', ')}.`,
    };
  } catch {
    return { error: 'Você não tem permissão para criar cadastros.' };
  }
}

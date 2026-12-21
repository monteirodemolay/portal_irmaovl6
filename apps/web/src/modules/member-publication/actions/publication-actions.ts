'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createServerContainer } from '@vl6/infra';
import type { MemberPublication, MemberPublicationInput } from '@vl6/domain';
import { requireSession } from '@/lib/auth/require-session';
import { invalidarPublicacoes } from '@/lib/public-site/invalidar-site-publico';
import {
  GESTAO_PUBLICACOES_PATH,
  MINHAS_PUBLICACOES_PATH,
  PUBLICACOES_PATH,
} from '../lib/publication-view';

export interface PublicationActionState {
  error: string | null;
}

function text(formData: FormData, nome: string): string | null {
  const value = formData.get(nome);
  return typeof value === 'string' ? value : null;
}

function inputFrom(formData: FormData): MemberPublicationInput {
  return {
    estante: text(formData, 'estante') ?? '',
    tipo: text(formData, 'tipo') ?? '',
    titulo: text(formData, 'titulo') ?? '',
    subtitulo: text(formData, 'subtitulo'),
    etiquetas: text(formData, 'etiquetas'),
    formato: text(formData, 'formato') ?? '',
    texto: text(formData, 'texto'),
    arquivoUrl: text(formData, 'arquivoUrl'),
    arquivoNome: text(formData, 'arquivoNome'),
    linkExterno: text(formData, 'linkExterno'),
    isbnDoi: text(formData, 'isbnDoi'),
    capaUrl: text(formData, 'capaUrl'),
    eventId: text(formData, 'eventId'),
    coautoresMemberIds: formData
      .getAll('coautoresMemberIds')
      .filter((v): v is string => typeof v === 'string' && v.length > 0),
    coautoresExternos: text(formData, 'coautoresExternos'),
    visibilidade: text(formData, 'visibilidade') ?? '',
    grauMinimo: text(formData, 'grauMinimo'),
    semConteudoReservado: formData.get('semConteudoReservado') === 'on',
  };
}

function revalidarTelas(pub?: MemberPublication) {
  invalidarPublicacoes();
  revalidatePath(PUBLICACOES_PATH, 'layout');
  revalidatePath(GESTAO_PUBLICACOES_PATH);
  revalidatePath('/inicio/publicacoes', 'layout');
  revalidatePath('/inicio/ex-veneraveis', 'layout');
  if (pub) revalidatePath(`/admin/novo/teste-irmao/comunidade/${pub.autorMemberId}`);
  revalidatePath('/admin/novo/teste-irmao/meu-perfil');
}

/** Aviso só ao autor (Central enxuta): o site aprovou ou devolveu. */
async function avisarAutor(
  container: ReturnType<typeof createServerContainer>,
  pub: MemberPublication,
  titulo: string,
  mensagem: string,
): Promise<void> {
  try {
    const autor = await container.repositories.member.findById(pub.autorMemberId);
    if (!autor?.userId) return;
    await container.useCases.notifyRecipient.execute({
      tenantId: pub.tenantId,
      destinatarioId: autor.userId,
      tipo: 'system',
      titulo,
      mensagem,
      link: `${PUBLICACOES_PATH}/${pub.id}`,
      priority: 'normal',
    });
  } catch (error) {
    console.error('[Publicações] aviso ao autor', error);
  }
}

/** Nova publicação ou edição: pelo próprio Irmão ou pela Gestão em nome dele. */
export async function savePublicationAction(
  _: PublicationActionState,
  formData: FormData,
): Promise<PublicationActionState> {
  const session = await requireSession();
  const container = createServerContainer();
  const id = text(formData, 'id');
  const autorMemberId = text(formData, 'autorMemberId');
  const publicar = formData.get('acao') === 'publicar';
  let destino: string;
  try {
    const result = await container.useCases.saveMemberPublication.execute(session.authContext, {
      id: id || null,
      input: inputFrom(formData),
      publicar,
      autorMemberId: autorMemberId || null,
    });
    if (!result.ok) return { error: result.error.message };
    revalidarTelas(result.value.publication);
    destino = publicar
      ? `${PUBLICACOES_PATH}/${result.value.publication.id}`
      : autorMemberId
        ? GESTAO_PUBLICACOES_PATH
        : MINHAS_PUBLICACOES_PATH;
  } catch {
    return { error: 'Não foi possível salvar a publicação agora. Tente de novo.' };
  }
  redirect(destino);
}

/** Fila do site: o Venerável Mestre ou a Administração aprova ou devolve. */
export async function decidePublicationSiteAction(
  _: PublicationActionState,
  formData: FormData,
): Promise<PublicationActionState> {
  const session = await requireSession();
  const container = createServerContainer();
  const id = text(formData, 'id') ?? '';
  const decisao = formData.get('decisao') === 'aprovar' ? 'aprovar' : 'devolver';
  try {
    const result = await container.useCases.decidePublicationSite.execute(
      session.authContext,
      id,
      decisao,
      text(formData, 'motivo'),
    );
    if (!result.ok) return { error: result.error.message };
    const pub = result.value;
    await avisarAutor(
      container,
      pub,
      decisao === 'aprovar' ? 'Sua publicação está no site' : 'Pedido de site devolvido',
      decisao === 'aprovar'
        ? `"${pub.titulo}" foi aprovada e já aparece em Produções dos Irmãos.`
        : `"${pub.titulo}" continua para os Irmãos. Motivo: ${pub.site.motivo ?? ''}`,
    );
    revalidarTelas(pub);
    return { error: null };
  } catch {
    return { error: 'Não foi possível registrar a decisão agora.' };
  }
}

/** Encerrar (tirar do ar), reabrir ou excluir: autor ou moderação. */
export async function setPublicationSituationAction(
  _: PublicationActionState,
  formData: FormData,
): Promise<PublicationActionState> {
  const session = await requireSession();
  const container = createServerContainer();
  const id = text(formData, 'id') ?? '';
  const valor = text(formData, 'acao');
  const acao = valor === 'reabrir' ? 'reabrir' : valor === 'excluir' ? 'excluir' : 'encerrar';
  try {
    const result = await container.useCases.setPublicationSituation.execute(
      session.authContext,
      id,
      acao,
    );
    if (!result.ok) return { error: result.error.message };
    revalidarTelas(result.value);
  } catch {
    return { error: 'Não foi possível mudar a situação agora.' };
  }
  if (acao === 'excluir') redirect(MINHAS_PUBLICACOES_PATH);
  return { error: null };
}

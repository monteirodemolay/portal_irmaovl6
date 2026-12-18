'use server';

import { invalidarSitePublico } from '@/lib/public-site/invalidar-site-publico';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import {
  buildPalavraDoVeneravelHtml,
  palavraDoVeneravelSlug,
  palavraDoVeneravelTitulo,
} from '../lib/palavra-do-veneravel';
import { resolvePalavraDoVeneravelAccess } from '../lib/palavra-do-veneravel-access';
import {
  listWixCategoryPosts,
  revertNewsFromPublicPortal,
  syncNewsToPublicPortal,
} from '@/lib/content/wix-public-sync';
import { isPalavraDoVeneravel } from '../lib/palavra-do-veneravel';

export interface PalavraDoVeneravelActionState {
  error: string | null;
  success?: string;
}

/**
 * Publicação pelo acesso próprio do Venerável. Ele informa só tema,
 * subtítulo opcional, texto, foto opcional, quem assina (ele ou o
 * substituto, sempre da Gestão vigente) e, se quiser, o dia/hora do
 * agendamento. Título, endereço, categoria, saudação, assinatura e
 * formatação são montados aqui, sempre no mesmo padrão, sem depender de
 * evento. A Palavra é sempre pública: ao publicar (agora ou no horário
 * agendado), aparece no Portal do Irmão e na página pública do Wix, sem
 * marcação nem aprovação extra. A autorização é conferida no caso de uso,
 * pelo cargo na Gestão vigente ou pela Administração, nunca só pela tela.
 */
export async function publishPalavraDoVeneravelAction(
  _prevState: PalavraDoVeneravelActionState,
  formData: FormData,
): Promise<PalavraDoVeneravelActionState> {
  const session = await requireSession();
  const access = await resolvePalavraDoVeneravelAccess(session.authContext);
  if (!access.podePublicar) {
    return { error: 'Este acesso é só do Venerável Mestre da Gestão vigente.' };
  }
  if (!access.veneravelNome) {
    return {
      error:
        'A Gestão vigente ainda não tem Venerável Mestre cadastrado. Peça à Administração para conferir a diretoria ativa.',
    };
  }

  const tema = String(formData.get('tema') ?? '').trim();
  const subtitulo = String(formData.get('subtitulo') ?? '').trim() || null;
  const texto = String(formData.get('texto') ?? '').trim();
  const imagemCapaUrl = String(formData.get('imagemCapaUrl') ?? '').trim() || null;
  const id = String(formData.get('id') ?? '').trim() || null;
  const intent = String(formData.get('intent') ?? 'rascunho');
  const publicar = intent === 'publicar';
  const agendar = intent === 'agendar';

  // Quem assina vem sempre da Gestão vigente: o Venerável ou o substituto
  // escolhido na tela. Nome e cargo são resolvidos aqui, no servidor.
  const assinanteMemberId = String(formData.get('assinanteMemberId') ?? '').trim();
  const assinante =
    access.assinantes.find((item) => item.memberId === assinanteMemberId) ??
    access.assinantes.find((item) => item.ehVeneravel) ??
    null;
  if (!assinante) {
    return {
      error:
        'Não foi possível identificar quem assina na Gestão vigente. Peça à Administração para conferir a diretoria ativa.',
    };
  }

  let agendadoPara: Date | null = null;
  if (agendar) {
    const valor = String(formData.get('agendadoPara') ?? '').trim();
    // O campo da tela já manda o instante em ISO (fuso do aparelho).
    const data = valor ? new Date(valor) : null;
    if (!data || Number.isNaN(data.getTime())) {
      return { error: 'Escolha o dia e a hora para agendar a publicação.' };
    }
    if (data.getTime() <= Date.now()) {
      return {
        error: 'O agendamento precisa ser para um dia/hora que ainda vai chegar.',
      };
    }
    agendadoPara = data;
  }

  if (tema.length < 3) return { error: 'Informe o tema da palavra.' };
  if (texto.length < 20) return { error: 'Escreva o texto da palavra antes de salvar.' };
  if (imagemCapaUrl) {
    try {
      new URL(imagemCapaUrl);
    } catch {
      return { error: 'A foto enviada não foi reconhecida. Tente enviar de novo.' };
    }
  }

  // Título e endereço acompanham a data escolhida na tela (a data da
  // palavra), tanto ao publicar na hora quanto ao agendar. Meio-dia de
  // Brasília evita virar o dia por fuso.
  const dataPalavraValor = String(formData.get('dataPalavra') ?? '').trim();
  const dataPalavra = /^\d{4}-\d{2}-\d{2}$/.test(dataPalavraValor)
    ? new Date(`${dataPalavraValor}T12:00:00-03:00`)
    : null;
  if (dataPalavraValor && (!dataPalavra || Number.isNaN(dataPalavra.getTime()))) {
    return { error: 'Confira a data da palavra.' };
  }
  const dataReferencia = dataPalavra ?? agendadoPara ?? new Date();
  const container = createServerContainer();
  const result = await container.useCases.publishPalavraDoVeneravel.execute(
    session.authContext,
    {
      id,
      titulo: palavraDoVeneravelTitulo(dataReferencia),
      subtitulo,
      slug: palavraDoVeneravelSlug(dataReferencia),
      imagemCapaUrl,
      conteudoHtml: buildPalavraDoVeneravelHtml({
        tema,
        subtitulo,
        texto,
        veneravelNome: assinante.nome,
        assinanteCargoLabel: assinante.cargoLabel,
        assinanteSubstituto: !assinante.ehVeneravel,
        gestaoNome: access.gestaoNome,
      }),
      publicar,
      agendadoPara,
      assinanteMemberId: assinante.memberId,
    },
  );
  if (!result.ok) return { error: result.error.message };

  // Palavra é sempre pública: publicou, sai também no vl6.com.br pelo mesmo
  // sincronizador das notícias. Falha do Wix não desfaz a publicação no
  // Portal; vira estado gravado na matéria. Rascunho e agendada não saem
  // ainda; voltar a rascunho retira do site público.
  try {
    await syncNewsToPublicPortal(container, result.value.id);
  } catch {
    // O sincronizador já registra o erro na matéria; aqui é só rede.
  }

  revalidatePath('/dashboard');
  revalidatePath('/palavra-do-veneravel');
  revalidatePath(`/palavra-do-veneravel/${result.value.slug}`);
  revalidatePath('/palavra-do-veneravel/publicar');
  revalidatePath('/noticias');
  invalidarSitePublico();

  if (publicar) {
    redirect(`/palavra-do-veneravel/${result.value.slug}`);
  }
  if (agendar && agendadoPara) {
    const quando = new Intl.DateTimeFormat('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'America/Sao_Paulo',
    }).format(agendadoPara);
    return {
      error: null,
      success: `Palavra agendada para ${quando}. Nesse dia ela entra sozinha no Portal do Irmão e no vl6.com.br.`,
    };
  }
  return { error: null, success: 'Rascunho salvo. Você pode continuar quando quiser.' };
}


/**
 * Exclui uma Palavra errada dos dois lugares: retira do site público
 * (vl6.com.br, voltando o post a rascunho no Wix) e exclui no Portal
 * interno. Só o Venerável da Gestão vigente ou a Administração, conferido
 * no servidor. Palavra importada do Wix não guarda o vínculo: o post é
 * localizado pelo endereço de origem gravado no texto. A tela pede
 * confirmação antes de chamar esta ação.
 */
export async function deletePalavraDoVeneravelAction(newsId: string): Promise<void> {
  const session = await requireSession();
  const access = await resolvePalavraDoVeneravelAccess(session.authContext);
  if (!access.podePublicar) {
    throw new Error('Este acesso é só do Venerável Mestre da Gestão vigente.');
  }
  const container = createServerContainer();
  const current = await container.repositories.news.findById(newsId);
  if (
    !current ||
    current.tenantId !== session.authContext.tenantId ||
    !isPalavraDoVeneravel(current)
  ) {
    throw new Error('Palavra não encontrada.');
  }

  let wixPostId = current.wixPostId ?? null;
  if (!wixPostId) {
    const sourceSlug = current.conteudoHtml
      ?.match(/vl6\.com\.br\/post\/([^"'<\s]+)/)?.[1]
      ?.replace(/\/$/, '');
    if (sourceSlug) {
      const posts = await listWixCategoryPosts('Palavra do Venerável').catch(() => null);
      const normalized = (value: string) => {
        try {
          return decodeURIComponent(value).normalize('NFC').toLowerCase();
        } catch {
          return value.normalize('NFC').toLowerCase();
        }
      };
      wixPostId =
        posts?.find((post) => normalized(post.slug) === normalized(sourceSlug))?.id ?? null;
    }
  }
  if (wixPostId) {
    await revertNewsFromPublicPortal(container, { ...current, wixPostId }).catch(
      () => undefined,
    );
  }

  const result = await container.useCases.deleteNews.execute(
    {
      ...session.authContext,
      permissions: [...session.authContext.permissions, 'news:delete'],
    },
    newsId,
  );
  if (!result.ok) throw new Error(result.error.message);

  revalidatePath('/dashboard');
  revalidatePath('/palavra-do-veneravel');
  revalidatePath('/palavra-do-veneravel/publicar');
  revalidatePath('/noticias');
  invalidarSitePublico();
}

'use server';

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
import { syncNewsToPublicPortal } from '@/lib/content/wix-public-sync';

export interface PalavraDoVeneravelActionState {
  error: string | null;
  success?: string;
}

/**
 * Publicação pelo acesso próprio do Venerável. Ele informa só tema,
 * subtítulo opcional, texto e foto opcional; título, endereço, categoria,
 * saudação, assinatura e formatação são montados aqui, sempre no mesmo
 * padrão. A Palavra é sempre pública: ao publicar, aparece no Portal do
 * Irmão e na página pública do Wix, sem marcação nem aprovação extra. A
 * autorização é conferida no caso de uso, pelo cargo na Gestão
 * vigente ou pela Administração, nunca só pela tela.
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
  const publicar = formData.get('intent') === 'publicar';

  if (tema.length < 3) return { error: 'Informe o tema da palavra.' };
  if (texto.length < 20) return { error: 'Escreva o texto da palavra antes de salvar.' };
  if (imagemCapaUrl) {
    try {
      new URL(imagemCapaUrl);
    } catch {
      return { error: 'A foto enviada não foi reconhecida. Tente enviar de novo.' };
    }
  }

  const hoje = new Date();
  const container = createServerContainer();
  const result = await container.useCases.publishPalavraDoVeneravel.execute(
    session.authContext,
    {
      id,
      titulo: palavraDoVeneravelTitulo(hoje),
      subtitulo,
      slug: palavraDoVeneravelSlug(hoje),
      imagemCapaUrl,
      conteudoHtml: buildPalavraDoVeneravelHtml({
        tema,
        subtitulo,
        texto,
        veneravelNome: access.veneravelNome,
        gestaoNome: access.gestaoNome,
      }),
      publicar,
    },
  );
  if (!result.ok) return { error: result.error.message };

  // Palavra é sempre pública: publicou, sai também no vl6.com.br pelo mesmo
  // sincronizador das notícias. Falha do Wix não desfaz a publicação no
  // Portal; vira estado gravado na matéria. Rascunho não sai e, se a
  // palavra estava no ar, voltar a rascunho retira do site público.
  try {
    await syncNewsToPublicPortal(container, result.value.id);
  } catch {
    // O sincronizador já registra o erro na matéria; aqui é só rede.
  }

  revalidatePath('/dashboard');
  revalidatePath('/palavra-do-veneravel');
  revalidatePath(`/palavra-do-veneravel/${result.value.slug}`);
  revalidatePath('/noticias');

  if (publicar) {
    redirect(`/palavra-do-veneravel/${result.value.slug}`);
  }
  return { error: null, success: 'Rascunho salvo. Você pode continuar quando quiser.' };
}

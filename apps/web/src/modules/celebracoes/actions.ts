'use server';

import { revalidatePath } from 'next/cache';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { podeGerirComemoracoes } from './carregar';
import { ASSINATURAS, gravarMensagem, type Assinatura } from './mensagens-do-chanceler';

export interface ComemoracaoActionState {
  error: string | null;
  success?: string | null;
}

const ROTAS = ['/admin/novo/teste-irmao', '/admin/novo/teste-irmao/fatos-da-semana'];

/** Grava (ou apaga, com texto vazio) a mensagem exclusiva do dia de alguém. */
export async function salvarMensagemChancelerAction(
  _prev: ComemoracaoActionState,
  formData: FormData,
): Promise<ComemoracaoActionState> {
  const session = await requireSession();
  const ctx = session.authContext;
  if (!(await podeGerirComemoracoes(ctx, session.user.id))) {
    return {
      error:
        'Somente o Chanceler, o Venerável, o Secretário ou o Administrador podem escrever a mensagem.',
    };
  }
  const chave = String(formData.get('chave') ?? '');
  const ano = Number(formData.get('ano'));
  const texto = String(formData.get('texto') ?? '')
    .trim()
    .slice(0, 1200);
  const assinaturaBruta = String(formData.get('assinatura') ?? '');
  if (!/^[\w-]{3,200}$/.test(chave) || !Number.isInteger(ano) || ano < 2000 || ano > 2100) {
    return { error: 'Dados inválidos.' };
  }
  const assinatura: Assinatura = (ASSINATURAS as readonly string[]).includes(assinaturaBruta)
    ? (assinaturaBruta as Assinatura)
    : ASSINATURAS[0];
  await gravarMensagem(ctx.tenantId, chave, ano, texto ? { texto, assinatura } : null, ctx.uid);
  for (const rota of ROTAS) revalidatePath(rota);
  return { error: null, success: texto ? 'Mensagem salva.' : 'Voltou ao texto pronto.' };
}

/**
 * Salva o WhatsApp de um familiar (cônjuge ou filho) no cadastro do Irmão.
 * Pode o próprio Irmão ou quem gere as comemorações.
 */
export async function salvarWhatsappFamiliarAction(
  _prev: ComemoracaoActionState,
  formData: FormData,
): Promise<ComemoracaoActionState> {
  const session = await requireSession();
  const ctx = session.authContext;
  const container = createServerContainer();
  const memberId = String(formData.get('memberId') ?? '');
  const kind = String(formData.get('kind') ?? '');
  const filhoId = String(formData.get('filhoId') ?? '');
  const numero = String(formData.get('numero') ?? '')
    .trim()
    .slice(0, 30);
  if (!memberId || (kind !== 'conjuge' && kind !== 'filho')) return { error: 'Dados inválidos.' };
  if (numero.replace(/\D/g, '').length < 10) return { error: 'Informe o WhatsApp com DDD.' };

  const member = await container.repositories.member.findById(memberId);
  if (!member || member.tenantId !== ctx.tenantId) return { error: 'Cadastro não encontrado.' };
  const proprio = member.userId === session.user.id || member.userId === ctx.uid;
  if (!proprio && !(await podeGerirComemoracoes(ctx, session.user.id))) {
    return { error: 'Sem permissão para salvar este número.' };
  }

  let atualizado = { ...member, updatedAt: new Date(), updatedBy: ctx.uid };
  if (kind === 'conjuge') {
    atualizado = { ...atualizado, conjugeWhatsapp: numero };
  } else {
    if (!member.filhos.some((f) => f.id === filhoId)) {
      return { error: 'Filho não encontrado no cadastro.' };
    }
    atualizado = {
      ...atualizado,
      filhos: member.filhos.map((f) => (f.id === filhoId ? { ...f, whatsapp: numero } : f)),
    };
  }
  await container.repositories.member.update(atualizado);
  for (const rota of ROTAS) revalidatePath(rota);
  return { error: null, success: 'Número salvo no cadastro do familiar.' };
}

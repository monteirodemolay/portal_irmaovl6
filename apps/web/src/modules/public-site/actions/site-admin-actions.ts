'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { getBoardPositionHierarchyRank, getBoardPositionLabel } from '@vl6/shared';
import { requireSession } from '@/lib/auth/require-session';
import { readWixPublicConfig } from '@/lib/content/wix-public-sync';
import { SITE_CACHE_TAG } from '../lib/load-site';
import {
  isSecaoChave,
  SECAO_SCHEMAS,
  SECAO_TITULOS,
  type GestaoConteudo,
} from '../lib/site-content';
import { gravarSecao } from '../lib/wix-site-api';

export interface SiteAdminState {
  ok: boolean;
  message: string | null;
}

async function exigirEditor() {
  const session = await requireSession();
  if (!hasPermission(session.authContext, 'news:manage')) {
    throw new Error('Sem permissão para editar o site público.');
  }
  return session;
}

/**
 * Salva uma seção do site público na coleção SitePublico do Wix e limpa o
 * cache das páginas. Nada é gravado no Firestore.
 */
export async function salvarSecaoSiteAction(
  chave: string,
  conteudoJson: string,
): Promise<SiteAdminState> {
  let session;
  try {
    session = await exigirEditor();
  } catch (error) {
    return { ok: false, message: (error as Error).message };
  }
  if (!isSecaoChave(chave)) return { ok: false, message: 'Seção desconhecida.' };

  let bruto: unknown;
  try {
    bruto = JSON.parse(conteudoJson);
  } catch {
    return { ok: false, message: 'Conteúdo inválido.' };
  }
  const parsed = SECAO_SCHEMAS[chave].safeParse(bruto);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const onde = issue?.path.join(' › ') ?? '';
    return {
      ok: false,
      message: `Confira o campo ${onde || 'destacado'}: ${issue?.message ?? 'valor inválido'}.`,
    };
  }

  const read = readWixPublicConfig();
  if (!('config' in read)) {
    return { ok: false, message: 'A chave do Wix (WIX_API_KEY) não está configurada na Vercel.' };
  }
  try {
    await gravarSecao(
      read.config,
      fetch,
      chave,
      SECAO_TITULOS[chave],
      parsed.data,
      session.user.email,
    );
  } catch (error) {
    return { ok: false, message: `Não foi possível gravar no Wix. ${(error as Error).message}` };
  }
  revalidateTag(SITE_CACHE_TAG);
  revalidatePath('/inicio', 'layout');
  return { ok: true, message: 'Salvo no Wix. O site já mostra a nova versão.' };
}

/** Limpa o cache do site público (ex.: depois de publicar matéria direto no Wix). */
export async function atualizarSitePublicoAction(): Promise<SiteAdminState> {
  try {
    await exigirEditor();
  } catch (error) {
    return { ok: false, message: (error as Error).message };
  }
  revalidateTag(SITE_CACHE_TAG);
  revalidatePath('/inicio', 'layout');
  return { ok: true, message: 'Site público atualizado.' };
}

/**
 * Traz a diretoria da Gestão vigente do cadastro do Portal, só com nome,
 * cargo e foto oficial, para o formulário da Gestão. É uma leitura única
 * feita por quem edita; o site público continua lendo só do Wix.
 */
export async function importarDiretoriaAction(): Promise<
  { ok: true; cargos: GestaoConteudo['cargos']; nome: string } | { ok: false; message: string }
> {
  let session;
  try {
    session = await exigirEditor();
  } catch (error) {
    return { ok: false, message: (error as Error).message };
  }
  try {
    const container = createServerContainer();
    const tenantId = session.authContext.tenantId;
    const term = await container.repositories.boardTerm.findActive(tenantId);
    if (!term) return { ok: false, message: 'Nenhuma Gestão vigente cadastrada no Portal.' };
    const assignments = await container.repositories.boardPositionAssignment.listByGestao(term.id);
    const seats = await Promise.all(
      assignments
        .filter((a) => !a.deletedAt)
        .map(async (a) => {
          const member = await container.repositories.member.findById(a.memberId);
          if (!member || member.deletedAt) return null;
          const foto =
            member.fotoUrl && member.fotoUrl.startsWith('https://') ? member.fotoUrl : '';
          return {
            rank: getBoardPositionHierarchyRank(a.cargo),
            ordem: a.ordem,
            cargo: getBoardPositionLabel(a.cargo),
            nome: member.nomeCompleto,
            fotoUrl: foto,
          };
        }),
    );
    const cargos = seats
      .filter((s): s is NonNullable<typeof s> => s !== null)
      .sort((a, b) => a.rank - b.rank || a.ordem - b.ordem)
      .map(({ cargo, nome, fotoUrl }) => ({ cargo, nome, fotoUrl }));
    return { ok: true, cargos, nome: term.nome };
  } catch {
    return {
      ok: false,
      message: 'Não foi possível ler o cadastro do Portal agora. Tente mais tarde.',
    };
  }
}

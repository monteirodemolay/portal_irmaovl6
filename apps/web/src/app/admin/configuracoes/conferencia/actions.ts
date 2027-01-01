'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { hasPermission } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { carregarDadosDaConferencia } from './carregar';
import { compararDados } from './comparar';

export interface LigarCunhadasState {
  erro: string | null;
  ligadas?: number;
}

/**
 * Liga ao Irmão a cunhada de mesmo nome na Fraternidade, depois da confirmação
 * da Administração. Só grava a ligação: nome, cargo e situação ficam iguais.
 * As linhas são recalculadas aqui, e só entram as que estavam na tela e ainda
 * têm nome único nos dois lados.
 */
export async function ligarCunhadasAction(
  _prev: LigarCunhadasState,
  formData: FormData,
): Promise<LigarCunhadasState> {
  const { authContext } = await requireSession();
  if (
    !hasPermission(authContext, 'tenant:manage') ||
    !hasPermission(authContext, 'paramasonicEntity:manage')
  ) {
    return { erro: 'Só a Administração pode fazer isso.' };
  }
  const pedidas = new Set(formData.getAll('linha').map(String));
  const dados = await carregarDadosDaConferencia(authContext.tenantId);
  const container = createServerContainer();
  let ligadas = 0;
  const falhas: string[] = [];
  for (const linha of compararDados(dados)) {
    if (!linha.ligacao || !pedidas.has(linha.id)) continue;
    const { integranteId, memberId } = linha.ligacao;
    const atual = dados.integrantesDaFraternidade.find((i) => i.id === integranteId)!;
    const resultado = await container.useCases.updateParamasonicEntityMember
      .execute(authContext, {
        id: atual.id,
        nomeCompleto: atual.nomeCompleto,
        // Registro antigo pode não ter o campo, e o banco recusa `undefined`.
        contato: atual.contato ?? null,
        cargo: atual.cargo ?? null,
        categoria: atual.categoria ?? null,
        situacao: atual.situacao,
        dataIngresso: atual.dataIngresso ?? null,
        ligarAoIrmaoId: memberId,
      })
      // Uma falha não interrompe as demais: o nome do Irmão volta no aviso.
      .catch((erro: unknown) => {
        console.error('[ligarCunhadas]', integranteId, erro);
        return null;
      });
    if (resultado?.ok) ligadas += 1;
    else falhas.push(linha.titulo);
  }
  revalidatePath('/admin/configuracoes/conferencia');
  revalidatePath('/admin/pessoas/paramaconicas', 'layout');
  revalidateTag('paramaconicas-da-loja');
  return {
    erro: falhas.length ? `Não foi possível ligar: ${falhas.join(', ')}.` : null,
    ligadas,
  };
}

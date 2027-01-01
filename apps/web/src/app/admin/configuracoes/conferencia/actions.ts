'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { hasPermission, type DadoDeContato } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { executarBackup } from '@/app/api/cron/daily-backup/executar-backup';
import { requireSession } from '@/lib/auth/require-session';
import { invalidarSitePublico } from '@/lib/public-site/invalidar-site-publico';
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

export interface UnirContatosState {
  erro: string | null;
  aviso?: string;
}

/** Quantos Irmãos são gravados ao mesmo tempo. */
const IRMAOS_JUNTOS = 6;

/**
 * Passa contatos e redes para o registro único. Sem `linha`, une tudo o que é
 * igual ou só existe no registro antigo; com `linha` e `escolha`, grava a
 * decisão da Administração sobre um dado. A primeira união começa pela cópia
 * de segurança completa, conferida; sem ela, nada é gravado. O registro
 * antigo fica guardado (documento 41).
 */
export async function unirContatosAction(
  _prev: UnirContatosState,
  formData: FormData,
): Promise<UnirContatosState> {
  const { authContext } = await requireSession();
  if (
    !hasPermission(authContext, 'tenant:manage') ||
    !hasPermission(authContext, 'member:update') ||
    !hasPermission(authContext, 'memberCentral:manage')
  ) {
    return { erro: 'Só a Administração pode fazer isso.' };
  }
  const umaLinha = formData.get('linha');
  const escolha = formData.get('escolha');
  if (umaLinha && escolha !== 'atual' && escolha !== 'antigo') {
    return { erro: 'Escolha qual dos dois vale.' };
  }

  const dados = await carregarDadosDaConferencia(authContext.tenantId);
  const pendentes = compararDados(dados).filter(
    (l) => l.contato && (umaLinha ? l.id === umaLinha : l.resultado !== 'decidir'),
  );
  if (pendentes.length === 0) return { erro: null, aviso: 'Não há nada a unir.' };

  const jaCopiado = dados.irmaos.some((m) => m.dadosUnificados?.length);
  let copia = '';
  if (!umaLinha || !jaCopiado) {
    try {
      const { conferida } = await executarBackup({
        completo: true,
        conferir: true,
        origem: 'unirContatosAction',
      });
      copia = `Cópia de segurança completa feita${conferida ? ' e conferida' : ''}. `;
    } catch (erro) {
      console.error('[unirContatos] cópia de segurança', erro);
      return { erro: 'A cópia de segurança não terminou. Nada foi unido.' };
    }
  }

  const porIrmao = new Map<string, { nome: string; dado?: DadoDeContato }>();
  for (const l of pendentes) {
    porIrmao.set(l.contato!.memberId, {
      nome: l.titulo,
      dado: umaLinha ? l.contato!.dado : undefined,
    });
  }
  const { unificarContatosDoIrmao } = createServerContainer().useCases;
  const fila = [...porIrmao];
  const falhas: string[] = [];
  let unidos = 0;
  for (let i = 0; i < fila.length; i += IRMAOS_JUNTOS) {
    await Promise.all(
      fila.slice(i, i + IRMAOS_JUNTOS).map(async ([memberId, { nome, dado }]) => {
        const resultado = await unificarContatosDoIrmao
          .execute(authContext, {
            memberId,
            ...(dado ? { dado, escolha: escolha as 'atual' | 'antigo' } : {}),
          })
          // Uma falha não interrompe as demais: o nome do Irmão volta no aviso.
          .catch((erro: unknown) => {
            console.error('[unirContatos]', memberId, erro);
            return null;
          });
        if (resultado?.ok) unidos += resultado.value.unidos.length;
        else falhas.push(nome);
      }),
    );
  }

  revalidatePath('/admin/configuracoes/conferencia');
  revalidatePath('/admin/pessoas/irmaos', 'layout');
  revalidatePath('/irmaos', 'layout');
  revalidatePath('/admin/novo/teste-irmao', 'layout');
  invalidarSitePublico('gestoes');
  return {
    erro: falhas.length ? `Não foi possível unir: ${falhas.join(', ')}.` : null,
    aviso: copia + `${unidos} ${unidos === 1 ? 'dado unido' : 'dados unidos'}.`,
  };
}

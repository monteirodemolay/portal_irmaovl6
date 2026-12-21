import 'server-only';
import { createServerContainer } from '@vl6/infra';
import { diaEHora } from './colecoes';
import { nomeDoMes } from './painel';

/** Mês (AAAA-MM) que acabou de fechar, se hoje for dia 1 em Brasília; senão null. */
export function mesQueFechouHoje(agora = new Date()): string | null {
  const hoje = diaEHora(agora).dia;
  if (!hoje.endsWith('-01')) return null;
  const [a, m] = hoje.split('-').map(Number) as [number, number];
  return new Date(Date.UTC(a, m - 2, 1)).toISOString().slice(0, 7);
}

/**
 * No dia 1, avisa a Administração (quem tem `tenant:manage`) pelas
 * Notificações do Portal que o relatório do mês anterior está pronto
 * (Luís, 20/12/2026: aviso no Portal, sem e-mail). A chave evita aviso
 * repetido se a rotina rodar duas vezes.
 */
export async function avisarRelatorioDoMes(tenantId: string, mes: string): Promise<number> {
  const container = createServerContainer();
  const [roles, users] = await Promise.all([
    container.repositories.role.listByTenant(tenantId),
    container.repositories.user.listByTenant(tenantId),
  ]);
  const papeis = new Set(
    roles.filter((r) => r.permissoes.includes('tenant:manage')).map((r) => r.id),
  );
  const destinatarios = users.filter((u) => u.statusConta === 'active' && papeis.has(u.roleId));
  for (const u of destinatarios) {
    await container.useCases.notifyRecipient.execute({
      tenantId,
      destinatarioId: u.id,
      tipo: 'system',
      titulo: `Relatório de Métricas de ${nomeDoMes(mes)} pronto`,
      mensagem:
        'O Painel de Métricas já tem o resumo do mês, com o PDF para mostrar em sessão e o Excel com os detalhes.',
      link: `/admin/metricas?mes=${mes}`,
      priority: 'normal',
      actionLabel: 'Abrir o Painel',
      dedupeKey: `metricas-relatorio:${mes}:${u.id}`,
    });
  }
  return destinatarios.length;
}

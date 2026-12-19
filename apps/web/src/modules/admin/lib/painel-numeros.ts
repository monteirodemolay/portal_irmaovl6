import type { DashboardOverviewData, OverviewMetric, OverviewTask } from './dashboard-overview-model';
import type { AdminWorkspaceArea } from './admin-tool-directory';
import { MODULOS_GESTAO } from './modulos-gestao';

/** Números do panorama que pertencem ao módulo, na ordem definida para ele. */
export function numerosDoModulo(
  dados: DashboardOverviewData,
  modulo: AdminWorkspaceArea,
): OverviewMetric[] {
  const todos = new Map<string, OverviewMetric>();
  for (const grupo of dados.modules) for (const m of grupo.metrics) todos.set(m.key, m);
  return MODULOS_GESTAO[modulo].numeros
    .map((chave) => todos.get(chave))
    .filter((m): m is OverviewMetric => Boolean(m && m.state === 'ready' && m.value !== null));
}

/** Pendências do panorama cujo endereço pertence ao módulo. */
export function pendenciasDoModulo(
  dados: DashboardOverviewData,
  modulo: AdminWorkspaceArea,
): OverviewTask[] {
  const prefixos = MODULOS_GESTAO[modulo].pendencias;
  return dados.tasks.filter((t) => {
    const caminho = t.href.split('?')[0] ?? t.href;
    return prefixos.some((p) => caminho === p || caminho.startsWith(`${p}/`));
  });
}

/** Soma das pendências do módulo, para o selo do card de entrada. */
export function totalPendente(dados: DashboardOverviewData, modulo: AdminWorkspaceArea): number {
  return pendenciasDoModulo(dados, modulo).reduce((soma, t) => soma + (t.count ?? 0), 0);
}

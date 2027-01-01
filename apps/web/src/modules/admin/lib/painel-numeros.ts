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

/** Dono de uma pendência: o prefixo mais específico, para não contar em dois módulos. */
function moduloDaPendencia(href: string): AdminWorkspaceArea | null {
  const caminho = href.split('?')[0] ?? href;
  let dono: { modulo: AdminWorkspaceArea; tamanho: number } | null = null;
  for (const [modulo, { pendencias }] of Object.entries(MODULOS_GESTAO))
    for (const p of pendencias)
      if ((caminho === p || caminho.startsWith(`${p}/`)) && p.length > (dono?.tamanho ?? 0))
        dono = { modulo: modulo as AdminWorkspaceArea, tamanho: p.length };
  return dono?.modulo ?? null;
}

/** Pendências do panorama cujo endereço pertence ao módulo. */
export function pendenciasDoModulo(
  dados: DashboardOverviewData,
  modulo: AdminWorkspaceArea,
): OverviewTask[] {
  return dados.tasks.filter((t) => moduloDaPendencia(t.href) === modulo);
}

/** Soma das pendências do módulo, para o selo do card de entrada. */
export function totalPendente(dados: DashboardOverviewData, modulo: AdminWorkspaceArea): number {
  return pendenciasDoModulo(dados, modulo).reduce((soma, t) => soma + (t.count ?? 0), 0);
}

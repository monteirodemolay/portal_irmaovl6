import 'server-only';
import { hasPermission, type AuthContext } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { eventoEntraNoRoteiro, type EventoDoRoteiro } from './roteiro';
import { somarDias } from './semana';

export async function carregarEventosDoRoteiro(
  ctx: AuthContext,
  segunda: string,
): Promise<EventoDoRoteiro[]> {
  if (!hasPermission(ctx, 'event:read')) return [];
  try {
    const container = createServerContainer();
    // Segunda 00h até a segunda seguinte 00h, horário de Brasília (UTC-3).
    const de = new Date(`${segunda}T03:00:00Z`);
    const ate = new Date(`${somarDias(segunda, 7)}T03:00:00Z`);
    const eventos = await container.useCases.listEventsInRange.execute(ctx, { from: de, to: ate });
    return eventos.flatMap((e) => {
      const inicio = new Date(e.dataInicio);
      if (inicio < de || inicio >= ate) return [];
      const { entra, sessaoEspecial } = eventoEntraNoRoteiro(e);
      if (!entra) return [];
      return [{ titulo: e.titulo, dataInicio: inicio, local: e.local ?? null, sessaoEspecial }];
    });
  } catch {
    return [];
  }
}

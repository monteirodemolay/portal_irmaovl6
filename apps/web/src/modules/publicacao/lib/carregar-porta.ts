import 'server-only';
import type { AuthContext, Event } from '@vl6/domain';
import type { ServerContainer } from '@vl6/infra';
import { itensDoAcervo } from './destinos';
import { linhaDoAcontecimento, ordenarParaContinuar, type LinhaDoAcontecimento } from './linha';

const PROXIMOS = 20;
const ANTERIORES = 40;

/**
 * "Continuar um acontecimento": o que está perto de hoje e todos os
 * rascunhos, com o que falta em cada um. Lê só estes acontecimentos e o
 * conteúdo ligado a eles; a busca carrega o restante quando alguém procura.
 */
export async function carregarParaContinuar(
  container: ServerContainer,
  ctx: AuthContext,
  now: Date = new Date(),
): Promise<LinhaDoAcontecimento[]> {
  const eventos = container.repositories.event;
  const [rascunhos, proximos, anteriores] = await Promise.all([
    eventos.listDrafts(ctx.tenantId),
    eventos.listUpcoming(ctx.tenantId, now, { limit: PROXIMOS }).then((p) => p.items),
    eventos
      .listInRange(ctx.tenantId, new Date(now.getTime() - 60 * 86_400_000), now)
      .then((itens) => itens.slice(-ANTERIORES)),
  ]);
  const porId = new Map<string, Event>();
  for (const event of [...rascunhos, ...proximos, ...anteriores]) {
    if (!event.deletedAt && event.tipo !== 'aniversario') porId.set(event.id, event);
  }
  const escolhidos = ordenarParaContinuar([...porId.values()], now);
  const ids = escolhidos.map((event) => event.id);
  if (ids.length === 0) return [];
  const [noticias, acervo] = await Promise.all([
    container.repositories.news.listByEventIds(ctx.tenantId, ids),
    container.repositories.archiveItem.listByEventIds(ctx.tenantId, ids),
  ]);
  const comNoticia = new Set(noticias.map((n) => n.eventId));
  const comFotos = new Set(itensDoAcervo(acervo).map((a) => a.eventId));
  return escolhidos.map((event) =>
    linhaDoAcontecimento(event, now, {
      relato: comNoticia.has(event.id),
      fotos: comFotos.has(event.id),
    }),
  );
}

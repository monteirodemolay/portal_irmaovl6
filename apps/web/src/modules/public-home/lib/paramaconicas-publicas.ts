import type { Event, ParamasonicEntity } from '@vl6/domain';
import { acontecimentoNaAgenda } from '@vl6/domain';
import { selectPublicAgenda, type PublicAgendaItem } from './public-home';

export interface ParamaconicaPublica {
  /** Só para achar os eventos ligados à entidade. */
  entityId: string;
  slug: string;
  nome: string;
  chamada: string;
  texto: string[];
  instagramHandle: string | null;
  instagramUrl: string | null;
  brasaoUrl: string | null;
}

/** Ordem do Site: as três de sempre primeiro, as demais por nome. */
const ORDEM: string[] = ['female_fraternity', 'demolay', 'jobs_daughters'];
const posicao = (kind: string) => (ORDEM.includes(kind) ? ORDEM.indexOf(kind) : ORDEM.length);

/** Lista branca: só o que foi publicado na ficha, nunca integrante. */
export function selecionarParamaconicas(entidades: ParamasonicEntity[]): ParamaconicaPublica[] {
  return entidades
    .filter((e) => !e.deletedAt && e.paginaSite?.situacao === 'publicado')
    .sort(
      (a, b) =>
        posicao(a.kind) - posicao(b.kind) ||
        a.paginaSite!.titulo.localeCompare(b.paginaSite!.titulo, 'pt-BR'),
    )
    .map((e) => {
      const pagina = e.paginaSite!;
      return {
        entityId: e.id,
        slug: pagina.slug,
        nome: pagina.titulo,
        chamada: pagina.chamada,
        texto: pagina.texto
          .split(/\n\s*\n/)
          .map((p) => p.trim())
          .filter(Boolean),
        instagramHandle: pagina.instagram ? `@${pagina.instagram}` : null,
        instagramUrl: pagina.instagram ? `https://www.instagram.com/${pagina.instagram}` : null,
        brasaoUrl: e.crestUrl ?? e.logoUrl ?? null,
      };
    });
}

/** Próximos eventos públicos ligados a cada entidade, pela mesma regra da agenda do Site. */
export function agendaPorEntidade(
  eventos: Event[],
  now = new Date(),
): Record<string, PublicAgendaItem[]> {
  const grupos: Record<string, Event[]> = {};
  for (const evento of eventos) {
    if (evento.agendaContext !== 'paramaconica' || !evento.paramasonicEntityId) continue;
    if (!acontecimentoNaAgenda(evento)) continue;
    (grupos[evento.paramasonicEntityId] ??= []).push(evento);
  }
  return Object.fromEntries(
    Object.entries(grupos).map(([id, lista]) => [id, selectPublicAgenda(lista as never[], now)]),
  );
}

/** "Fraternidade Feminina, Ordem DeMolay e Filhas de Jó". */
export function nomesEmFrase(nomes: string[]): string {
  return new Intl.ListFormat('pt-BR', { type: 'conjunction' }).format(nomes);
}

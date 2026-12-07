import type { Event, GalleryMedia, ParamasonicEntity } from '@vl6/domain';
import { FRATERNAL_AFFILIATION_LABELS, PARAMASONIC_NUCLEI_BY_KIND } from '@vl6/shared';

/**
 * Conteúdo aberto das entidades paramaçônicas servido ao site da Loja. Só sai
 * o que é institucional: nome da entidade, núcleos e agenda com nível de
 * acesso público. Nunca sai nome, contato, parentesco ou foto de integrante,
 * principalmente de menores (docs/legal/01, entrada de entidades paramaçônicas).
 */
export interface PublicEntityEvent {
  id: string;
  titulo: string;
  descricao: string | null;
  local: string;
  inicio: string;
  fim: string | null;
}

export interface PublicEntityPhoto {
  id: string;
  url: string;
  legenda: string | null;
}

export interface PublicEntity {
  id: string;
  tipo: string;
  nome: string;
  nomeCurto: string;
  entidadeResponsavel: string;
  brasaoUrl: string | null;
  logoUrl: string | null;
  nucleos: Array<{
    chave: string;
    nome: string;
    idadeMinima: number | null;
    idadeMaxima: number | null;
  }>;
  agenda: PublicEntityEvent[];
  fotos: PublicEntityPhoto[];
}

export function buildPublicEntities(
  entities: ParamasonicEntity[],
  events: Event[],
  now: Date,
  photosByEntity: ReadonlyMap<string, GalleryMedia[]> = new Map(),
): PublicEntity[] {
  return entities
    .filter((e) => e.deletedAt === null && e.situacao !== 'inativa' && e.modules.publicPage)
    .map((entity) => ({
      id: entity.id,
      tipo: FRATERNAL_AFFILIATION_LABELS[entity.kind],
      nome: entity.name,
      nomeCurto: entity.shortName,
      entidadeResponsavel: entity.parentUnitName,
      brasaoUrl: entity.crestUrl,
      logoUrl: entity.logoUrl,
      nucleos: (PARAMASONIC_NUCLEI_BY_KIND[entity.kind] ?? []).map((n) => ({
        chave: n.key,
        nome: n.label,
        idadeMinima: n.minAge,
        idadeMaxima: n.maxAge,
      })),
      agenda: entity.modules.agenda
        ? events
            .filter(
              (ev) =>
                ev.deletedAt === null &&
                ev.agendaContext === 'paramaconica' &&
                ev.paramasonicEntityId === entity.id &&
                ev.nivelAcesso === 'publico' &&
                ev.dataInicio >= now,
            )
            .sort((a, b) => a.dataInicio.getTime() - b.dataInicio.getTime())
            .map((ev) => ({
              id: ev.id,
              titulo: ev.titulo,
              descricao: ev.descricao,
              local: ev.local,
              inicio: ev.dataInicio.toISOString(),
              fim: ev.dataFim ? ev.dataFim.toISOString() : null,
            }))
        : [],
      // Só foto publicada, com autorização de imagem registrada e liberada para o site.
      fotos: entity.modules.content
        ? (photosByEntity.get(entity.id) ?? [])
            .filter(
              (m) =>
                m.deletedAt === null &&
                m.tipo === 'foto' &&
                m.publicationState === 'publicado' &&
                m.publicarNoSite === true &&
                m.suspensaPorDenuncia !== true &&
                Boolean(m.imageAuthorization),
            )
            .map((m) => ({ id: m.id, url: m.url, legenda: m.legenda ?? null }))
        : [],
    }));
}

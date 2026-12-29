import type { Event, PersonalEvent } from '@vl6/domain';
import type { SessionAccessKind, SessionType, SessionWorkDegree } from '@vl6/shared';

export type CalendarSource = 'vl6' | 'google' | 'personal';
export type AgendaCategory =
  | 'sessao'
  | 'evento'
  | 'recesso'
  | 'paramaconica'
  | 'outra'
  | 'personal'
  | 'google';

export const SOURCE_LABELS: Record<CalendarSource, string> = {
  vl6: 'VL6',
  google: 'Google',
  personal: 'Pessoal',
};

export const SOURCE_BADGE_CLASS: Record<CalendarSource, string> = {
  vl6: 'bg-primary/10 text-primary',
  google: 'bg-purple-100 text-purple-700',
  personal: 'bg-emerald-100 text-emerald-700',
};

export const CATEGORY_LABELS: Record<AgendaCategory, string> = {
  sessao: 'Sessão',
  evento: 'Evento',
  recesso: 'Recesso Maçônico',
  paramaconica: 'Paramaçônica',
  outra: 'Outra data',
  personal: 'Pessoal',
  google: 'Google',
};

export const CATEGORY_BADGE_CLASS: Record<AgendaCategory, string> = {
  sessao: 'bg-primary/10 text-primary',
  evento: 'bg-sky-100 text-sky-700',
  recesso: 'bg-teal-100 text-teal-800',
  paramaconica: 'bg-violet-100 text-violet-700',
  outra: 'bg-slate-100 text-slate-700',
  personal: 'bg-emerald-100 text-emerald-700',
  google: 'bg-purple-100 text-purple-700',
};

/** Recorte mínimo de um evento Google já sincronizado localmente — ver módulo `integrations`. */
export interface GoogleCalendarEventSummary {
  id: string;
  titulo: string;
  inicio: Date;
  fim: Date;
  local: string | null;
}

/** Modelo único de exibição para todas as origens da Agenda Central. */
export interface CalendarItem {
  id: string;
  source: CalendarSource;
  category: AgendaCategory;
  titulo: string;
  inicio: Date;
  /** `null` = sem horário de término definido. */
  fim: Date | null;
  local: string | null;
  /** Nome da entidade/contexto de origem, quando aplicável. */
  contextLabel: string | null;
  /** O recesso é informativo e não gera conflito de horário. */
  isInformational: boolean;
  /** Classificação estruturada da Sessão. */
  session: {
    sessionType: SessionType;
    sessionNature: string;
    degreeWork: SessionWorkDegree | null;
    access: SessionAccessKind | null;
  } | null;
}

function eventCategory(event: Event): AgendaCategory {
  if (event.tipo === 'sessao') return 'sessao';
  if (event.tipo === 'recesso') return 'recesso';
  if (event.agendaContext === 'paramaconica') return 'paramaconica';
  if (event.agendaContext === 'outro') return 'outra';
  return 'evento';
}

export function toCalendarItems(
  vl6: Event[],
  personal: PersonalEvent[],
  google: GoogleCalendarEventSummary[],
  paramasonicEntityNames: Record<string, string> = {},
): CalendarItem[] {
  // Aniversário é data pessoal e nunca entra na Agenda (Luís, 29/12/2026).
  const eventosDaLoja = vl6.filter((event) => event.tipo !== 'aniversario');

  const items: CalendarItem[] = [
    ...eventosDaLoja.map((event): CalendarItem => ({
      id: event.id,
      source: 'vl6',
      category: eventCategory(event),
      titulo: event.titulo,
      inicio: event.dataInicio,
      fim: event.dataFim,
      local: event.local,
      contextLabel:
        event.agendaContext === 'paramaconica' && event.paramasonicEntityId
          ? (paramasonicEntityNames[event.paramasonicEntityId] ?? 'Entidade Paramaçônica')
          : event.agendaContext === 'outro'
            ? 'Outra atividade'
            : 'Verdadeira Luz nº 06',
      isInformational: event.tipo === 'recesso',
      session:
        event.tipo === 'sessao' && event.sessionType && event.sessionNature
          ? {
              sessionType: event.sessionType,
              sessionNature: event.sessionNature,
              degreeWork: event.degreeWork ?? null,
              access: event.access ?? null,
            }
          : null,
    })),
    ...personal.map((event): CalendarItem => ({
      id: event.id,
      source: 'personal',
      category: 'personal',
      titulo: event.titulo,
      inicio: event.dataInicio,
      fim: event.dataFim,
      local: event.local,
      contextLabel: 'Pessoal',
      isInformational: false,
      session: null,
    })),
    ...google.map((event): CalendarItem => ({
      id: event.id,
      source: 'google',
      category: 'google',
      titulo: event.titulo,
      inicio: event.inicio,
      fim: event.fim,
      local: event.local,
      contextLabel: 'Google Agenda',
      isInformational: false,
      session: null,
    })),
  ];

  return items.sort((a, b) => a.inicio.getTime() - b.inicio.getTime());
}

/**
 * IDs dos itens cujo horário se sobrepõe a outro. Ocorrências informativas (recesso) e itens sem término não participam da checagem.
 */
export function detectOverlaps(items: CalendarItem[]): Set<string> {
  const overlapping = new Set<string>();
  const relevant = items.filter(
    (item): item is CalendarItem & { fim: Date } => !item.isInformational && item.fim !== null,
  );

  for (let i = 0; i < relevant.length; i += 1) {
    for (let j = i + 1; j < relevant.length; j += 1) {
      const a = relevant[i]!;
      const b = relevant[j]!;
      if (a.inicio < b.fim && b.inicio < a.fim) {
        overlapping.add(a.id);
        overlapping.add(b.id);
      }
    }
  }

  return overlapping;
}

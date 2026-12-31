import type { Event } from '@vl6/domain';
import { EVENT_KIND_LABELS } from '@vl6/shared';

/** Uma linha da lista de acontecimentos da porta, pronta para o navegador. */
export interface LinhaDoAcontecimento {
  id: string;
  titulo: string;
  tipo: string;
  /** ISO. */
  data: string;
  local: string;
  boardTermId: string | null;
  situacao: 'Rascunho' | 'Publicado';
  /** O que falta ou onde está; na busca geral fica só o tipo e o local. */
  detalhe: string;
}

const MAXIMO_PUBLICADOS = 8;

/** Rascunhos sempre aparecem; dos publicados, os mais próximos de hoje. */
export function ordenarParaContinuar<T extends Pick<Event, 'rascunho' | 'dataInicio'>>(
  eventos: T[],
  now: Date,
): T[] {
  const distancia = (event: T) => Math.abs(event.dataInicio.getTime() - now.getTime());
  const perto = [...eventos].sort((a, b) => distancia(a) - distancia(b));
  return [
    ...perto.filter((event) => event.rascunho),
    ...perto.filter((event) => !event.rascunho).slice(0, MAXIMO_PUBLICADOS),
  ];
}

/** Próximo passo em linguagem simples. Recesso não tem relato nem fotos. */
export function oQueFalta(
  event: Pick<Event, 'dataInicio' | 'tipo' | 'rascunho' | 'exibirNaAgenda'>,
  now: Date,
  tem: { relato: boolean; fotos: boolean },
): string {
  const passou = event.dataInicio.getTime() < now.getTime();
  if (passou && event.tipo !== 'recesso') {
    if (!tem.relato && !tem.fotos) return 'Falta contar como foi e enviar fotos';
    if (!tem.relato) return 'Falta contar como foi';
    if (!tem.fotos) return 'Falta enviar fotos';
  }
  if (event.rascunho) return 'Falta escolher onde sai e publicar';
  return event.exibirNaAgenda === false
    ? 'Publicado, fora da Agenda'
    : 'Já está na Agenda dos Irmãos';
}

export function linhaDoAcontecimento(
  event: Event,
  now?: Date,
  tem?: { relato: boolean; fotos: boolean },
): LinhaDoAcontecimento {
  const tipo = EVENT_KIND_LABELS[event.tipo] ?? 'Acontecimento';
  return {
    id: event.id,
    titulo: event.titulo,
    tipo,
    data: event.dataInicio.toISOString(),
    local: event.local ?? '',
    boardTermId: event.boardTermId ?? null,
    situacao: event.rascunho ? 'Rascunho' : 'Publicado',
    detalhe:
      now && tem
        ? oQueFalta(event, now, tem)
        : [tipo, event.local?.trim()].filter(Boolean).join(', '),
  };
}

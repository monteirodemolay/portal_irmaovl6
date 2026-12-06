export interface BulkPublishState {
  message: string | null;
  failed: boolean;
}

export const BULK_PUBLISH_LIMIT = 50;

export interface BulkPublishOutcome {
  id: string;
  /** null quando publicou; senão o motivo em linguagem simples. */
  reason: string | null;
}

/** Ids marcados, sem repetição, vazios ou excesso. */
export function pickBulkIds(values: FormDataEntryValue[]): string[] {
  const ids = values.filter((v): v is string => typeof v === 'string' && v.trim() !== '');
  return [...new Set(ids)].slice(0, BULK_PUBLISH_LIMIT);
}

/** Resumo para o usuário: quantos foram ao ar e por que os outros não foram. */
export function summarizeBulkPublish(
  outcomes: BulkPublishOutcome[],
  noun: { singular: string; plural: string },
): BulkPublishState {
  if (outcomes.length === 0)
    return { message: `Marque ao menos um rascunho para publicar.`, failed: true };
  const ok = outcomes.filter((o) => o.reason === null).length;
  const skipped = outcomes.filter((o) => o.reason !== null);
  const done = `${ok} ${ok === 1 ? noun.singular : noun.plural} ${ok === 1 ? 'publicado' : 'publicados'}.`;
  if (skipped.length === 0) return { message: done, failed: false };
  const reasons = [...new Set(skipped.map((o) => o.reason))].join('; ');
  return {
    message: `${ok > 0 ? done + ' ' : ''}${skipped.length} não ${skipped.length === 1 ? 'foi publicado' : 'foram publicados'}: ${reasons}.`,
    failed: ok === 0,
  };
}

import type { ArchiveItem } from '@vl6/domain';

const DIA = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' });

/**
 * Álbuns em rascunho que parecem ser do mesmo fato: mesmo tipo e mesmo dia
 * do acontecimento aberto. O mais antigo, de preferência deste acontecimento,
 * é o que fica.
 */
export function gruposRepetidos(
  itens: ArchiveItem[],
  diaDoItem: (item: ArchiveItem) => Date | null,
  aberto: { id: string; data: Date },
): Array<{ principal: ArchiveItem; repetidos: ArchiveItem[] }> {
  const dia = DIA.format(aberto.data);
  const porTipo = new Map<string, ArchiveItem[]>();
  for (const item of itens) {
    if (item.deletedAt || item.origemNewsId || item.publicacaoStatus !== 'rascunho') continue;
    const data = diaDoItem(item);
    if (!data || DIA.format(data) !== dia) continue;
    porTipo.set(item.tipo, [...(porTipo.get(item.tipo) ?? []), item]);
  }
  return [...porTipo.values()]
    .filter((grupo) => grupo.length > 1 && grupo.some((item) => item.eventId === aberto.id))
    .map((grupo) => {
      const ordem = [...grupo].sort(
        (a, b) =>
          Number(b.eventId === aberto.id) - Number(a.eventId === aberto.id) ||
          a.createdAt.getTime() - b.createdAt.getTime(),
      );
      return { principal: ordem[0]!, repetidos: ordem.slice(1) };
    });
}

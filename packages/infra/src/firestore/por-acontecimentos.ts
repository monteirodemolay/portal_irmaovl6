import type { CollectionReference } from 'firebase-admin/firestore';

/** Limite do Firestore para o operador `in`. */
const POR_CONSULTA = 30;

/**
 * Conteúdo vinculado a um conjunto de acontecimentos. Consulta só por
 * `eventId` (índice automático) e confere tenant e exclusão aqui.
 */
export async function buscarPorAcontecimentos<
  T extends { tenantId: string; deletedAt: Date | null },
>(collection: CollectionReference<T>, tenantId: string, eventIds: string[]): Promise<T[]> {
  const ids = [...new Set(eventIds)];
  const lotes: string[][] = [];
  for (let i = 0; i < ids.length; i += POR_CONSULTA) lotes.push(ids.slice(i, i + POR_CONSULTA));
  const snaps = await Promise.all(
    lotes.map((lote) => collection.where('eventId', 'in', lote).get()),
  );
  return snaps
    .flatMap((snap) => snap.docs.map((doc) => doc.data()))
    .filter((item) => item.tenantId === tenantId && !item.deletedAt);
}

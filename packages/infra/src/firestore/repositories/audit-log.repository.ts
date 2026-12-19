import {
  Timestamp,
  type Firestore,
  type FirestoreDataConverter,
  type QueryDocumentSnapshot,
} from 'firebase-admin/firestore';
import type {
  AuditLog,
  AuditLogFilters,
  IAuditLogRepository,
  PageRequest,
  PageResult,
} from '@vl6/domain';

const COLLECTION = 'auditLogs';

/**
 * `AuditLog` não estende `BaseEntity` (é append-only, sem os campos de
 * soft delete) — por isso usa um converter dedicado em vez de
 * `createEntityConverter`, que assume o formato de `BaseEntity`.
 */
const auditLogConverter: FirestoreDataConverter<AuditLog> = {
  toFirestore(entry: AuditLog) {
    const { id: _id, ...rest } = entry;
    return { ...rest, timestamp: Timestamp.fromDate(entry.timestamp) };
  },
  fromFirestore(snapshot: QueryDocumentSnapshot): AuditLog {
    const data = snapshot.data() as Omit<AuditLog, 'id' | 'timestamp'> & { timestamp: Timestamp };
    return { ...data, id: snapshot.id, timestamp: data.timestamp.toDate() };
  },
};

export class FirestoreAuditLogRepository implements IAuditLogRepository {
  private readonly collection;

  constructor(private readonly db: Firestore) {
    this.collection = db.collection(COLLECTION).withConverter(auditLogConverter);
  }

  /** Único método de escrita — nunca update/delete (docs/architecture/06 §6.7). */
  async append(entry: AuditLog): Promise<void> {
    await this.collection.doc(entry.id).set(entry);
  }

  async search(filters: AuditLogFilters, page: PageRequest): Promise<PageResult<AuditLog>> {
    let query = this.collection
      .where('tenantId', '==', filters.tenantId)
      .orderBy('timestamp', 'desc');

    if (filters.entidade) query = query.where('entidade', '==', filters.entidade);
    if (filters.entidadeId) query = query.where('entidadeId', '==', filters.entidadeId);
    if (filters.desde) query = query.where('timestamp', '>=', Timestamp.fromDate(filters.desde));
    if (filters.ate) query = query.where('timestamp', '<=', Timestamp.fromDate(filters.ate));

    // Quem fez e a ação não têm índice próprio: lê em lotes e filtra aqui,
    // até completar a página ou ler o limite de segurança (volume da Loja
    // é baixo; evita criar um índice por combinação de filtro).
    const filtraDepois = Boolean(filters.usuarioId || filters.acao);
    const passa = (e: AuditLog) =>
      (!filters.usuarioId || e.usuarioId === filters.usuarioId) &&
      (!filters.acao || e.acao === filters.acao);

    let cursorSnap = page.cursor ? await this.collection.doc(page.cursor).get() : null;
    if (cursorSnap && !cursorSnap.exists) cursorSnap = null;

    if (!filtraDepois) {
      const q = cursorSnap ? query.startAfter(cursorSnap) : query;
      const snap = await q.limit(page.limit + 1).get();
      const docs = snap.docs.slice(0, page.limit);
      const hasMore = snap.docs.length > page.limit;
      return {
        items: docs.map((doc) => doc.data()),
        nextCursor: hasMore ? (docs.at(-1)?.id ?? null) : null,
        hasMore,
      };
    }

    const LOTE = 300;
    const MAX_LIDOS = 3000;
    const itens: AuditLog[] = [];
    let ultimoId: string | null = null;
    let lidos = 0;
    let acabou = false;
    let ponto = cursorSnap;
    while (itens.length <= page.limit && lidos < MAX_LIDOS) {
      const q = ponto ? query.startAfter(ponto) : query;
      const snap = await q.limit(LOTE).get();
      lidos += snap.docs.length;
      for (const doc of snap.docs) {
        const e = doc.data();
        if (passa(e)) {
          itens.push(e);
          if (itens.length === page.limit) ultimoId = doc.id;
          if (itens.length > page.limit) break;
        }
      }
      if (snap.docs.length < LOTE) {
        acabou = true;
        break;
      }
      ponto = snap.docs.at(-1) ?? null;
    }
    const hasMore = itens.length > page.limit || (!acabou && lidos >= MAX_LIDOS);
    const pagina = itens.slice(0, page.limit);
    return {
      items: pagina,
      nextCursor: hasMore ? (ultimoId ?? pagina.at(-1)?.id ?? null) : null,
      hasMore,
    };
  }

  /**
   * Prazo de guarda (decisão de Luís, 19/12/2026): auditoria fica 2 anos.
   * Única exceção ao "nunca apagar": registros vencidos saem em lote.
   */
  async purgeBefore(tenantId: string, antes: Date, max: number): Promise<number> {
    const snap = await this.db
      .collection(COLLECTION)
      .where('tenantId', '==', tenantId)
      .where('timestamp', '<', Timestamp.fromDate(antes))
      // Usa o índice existente (tenantId + timestamp decrescente).
      .orderBy('timestamp', 'desc')
      .limit(max)
      .get();
    if (snap.empty) return 0;
    const batch = this.db.batch();
    for (const doc of snap.docs) batch.delete(doc.ref);
    await batch.commit();
    return snap.size;
  }
}

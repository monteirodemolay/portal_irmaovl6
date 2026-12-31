import { Timestamp, type Firestore, type Query } from 'firebase-admin/firestore';
import type { Event, IEventRepository, PageRequest, PageResult } from '@vl6/domain';
import { eventLocationKey, normalizeEventLocation } from '@vl6/shared';
import { createEntityConverter } from '../converters/entity.converter';
import { paginateInMemory } from '../paginate-in-memory';

const COLLECTION = 'events';
const DATE_FIELDS = ['dataInicio', 'dataFim'] as const;

/**
 * Preenche os campos da Fase 1 da Fundação do Acervo VL6
 * (docs/architecture/11-acervo-vl6.md §11.5) com um default seguro em
 * eventos gravados antes desta fase — sem isso, `boardTermId`/`nivelAcesso`/
 * `exibirNaLinhaDoTempo` viriam `undefined` do Firestore. Default de
 * `nivelAcesso` é "irmãos" (visibilidade equivalente à leitura atual, já
 * que todo Irmão tem `event:read`); `exibirNaLinhaDoTempo` default `true`.
 * `grau` (Central de Comunicação) segue o mesmo cuidado — default `null`
 * pra eventos gravados antes desse campo existir.
 */
function withDefaults(event: Event): Event {
  return {
    ...event,
    local: normalizeEventLocation(event.local),
    boardTermId: event.boardTermId ?? null,
    nivelAcesso: event.nivelAcesso ?? 'irmaos',
    exibirNaLinhaDoTempo: event.exibirNaLinhaDoTempo ?? true,
    grau: event.grau ?? null,
    agendaContext: event.agendaContext ?? 'loja',
    paramasonicEntityId: event.paramasonicEntityId ?? null,
    exigeConfirmacaoPresenca: presencaIndispensavel(event),
  };
}

/**
 * Desde 19/12/2026 (decisão de Luís) a confirmação de presença só vale nos
 * eventos marcados como "Presença indispensável", de qualquer tipo, Sessão
 * inclusive. Até essa data a Sessão nunca pedia confirmação e algumas
 * gravaram a marcação antiga ligada por herança: por isso a Sessão só conta
 * como indispensável se foi salva depois da mudança, quando a marcação
 * passou a aparecer no cadastro da Sessão e a valer de verdade.
 */
export const PRESENCA_EM_SESSAO_DESDE = new Date('2026-12-20T00:00:00.000Z');

function presencaIndispensavel(event: Event): boolean {
  if (!event.exigeConfirmacaoPresenca) return false;
  if (event.tipo !== 'sessao') return true;
  const salvoEm = event.updatedAt ? new Date(event.updatedAt) : null;
  return salvoEm !== null && salvoEm.getTime() >= PRESENCA_EM_SESSAO_DESDE.getTime();
}

/**
 * Aniversário é data pessoal, não evento da Loja (decisão de Luís,
 * 29/12/2026). Até essa data o cron `birthday-reminder` gravava um Evento
 * do tipo `aniversario` por Irmão. Os registros antigos continuam no banco,
 * mas ficam fora de todas as listas. Só `findById` ainda os encontra.
 */
function semAniversarios(events: Event[]): Event[] {
  return events.filter((event) => event.tipo !== 'aniversario');
}

export class FirestoreEventRepository implements IEventRepository {
  private readonly collection;

  constructor(private readonly db: Firestore) {
    this.collection = db
      .collection(COLLECTION)
      .withConverter(createEntityConverter<Event>(DATE_FIELDS));
  }

  async findById(id: string): Promise<Event | null> {
    const snap = await this.collection.doc(id).get();
    return snap.exists ? withDefaults(snap.data()!) : null;
  }

  async listUpcoming(tenantId: string, from: Date, page: PageRequest): Promise<PageResult<Event>> {
    const query = this.collection
      .where('tenantId', '==', tenantId)
      .where('deletedAt', '==', null)
      .where('dataInicio', '>=', Timestamp.fromDate(from))
      .orderBy('dataInicio', 'asc');
    return this.paginate(query, page);
  }

  async listAll(tenantId: string, page: PageRequest): Promise<PageResult<Event>> {
    const query = this.collection
      .where('tenantId', '==', tenantId)
      .where('deletedAt', '==', null)
      .orderBy('dataInicio', 'desc');
    return this.paginate(query, page);
  }

  async listInRange(tenantId: string, from: Date, to: Date): Promise<Event[]> {
    const snap = await this.collection
      .where('tenantId', '==', tenantId)
      .where('deletedAt', '==', null)
      .where('dataInicio', '>=', Timestamp.fromDate(from))
      .where('dataInicio', '<=', Timestamp.fromDate(to))
      .orderBy('dataInicio', 'asc')
      .get();
    return semAniversarios(snap.docs.map((doc) => withDefaults(doc.data())));
  }

  async countUpcomingByTenant(tenantId: string, from: Date): Promise<number> {
    const snap = await this.collection
      .where('tenantId', '==', tenantId)
      .where('deletedAt', '==', null)
      .where('dataInicio', '>=', Timestamp.fromDate(from))
      .count()
      .get();
    const total = snap.data().count;
    if (total === 0) return 0;
    const rascunhos = await this.listDrafts(tenantId);
    return total - rascunhos.filter((event) => event.dataInicio >= from).length;
  }

  async listDrafts(tenantId: string): Promise<Event[]> {
    // Só igualdades: usa os índices simples, sem índice composto novo.
    const snap = await this.collection
      .where('tenantId', '==', tenantId)
      .where('rascunho', '==', true)
      .get();
    return semAniversarios(snap.docs.map((doc) => withDefaults(doc.data())))
      .filter((event) => !event.deletedAt)
      .sort((a, b) => b.dataInicio.getTime() - a.dataInicio.getTime());
  }

  async listScheduled(tenantId: string): Promise<Event[]> {
    // Um campo só na consulta (índice automático); o tenant é conferido aqui.
    const snap = await this.collection.where('agendamentoPublicacao.para', '>', '').get();
    return snap.docs
      .map((doc) => withDefaults(doc.data()))
      .filter((event) => event.tenantId === tenantId && !event.deletedAt);
  }

  async listConcluded(
    tenantId: string,
    page: PageRequest,
    at: Date = new Date(),
  ): Promise<PageResult<Event>> {
    // "Passado" = dataFim (se houver) ou dataInicio antes de `at` — duas
    // consultas mescladas, mesma estratégia de `AnnouncementRepository`.
    const [semFim, comFim, excluidos] = await Promise.all([
      this.collection
        .where('tenantId', '==', tenantId)
        .where('deletedAt', '==', null)
        .where('dataFim', '==', null)
        .where('dataInicio', '<', Timestamp.fromDate(at))
        .get(),
      this.collection
        .where('tenantId', '==', tenantId)
        .where('deletedAt', '==', null)
        .where('dataFim', '<', Timestamp.fromDate(at))
        .get(),
      this.collection.where('tenantId', '==', tenantId).where('deletedAt', '!=', null).get(),
    ]);
    const byId = new Map<string, Event>();
    for (const doc of [...semFim.docs, ...comFim.docs, ...excluidos.docs]) {
      byId.set(doc.id, withDefaults(doc.data()));
    }
    const items = semAniversarios([...byId.values()]).sort(
      (a, b) => b.updatedAt.getTime() - a.updatedAt.getTime(),
    );
    return paginateInMemory(items, page);
  }

  private async paginate(query: Query<Event>, page: PageRequest): Promise<PageResult<Event>> {
    let paged = query;
    if (page.cursor) {
      const cursorDoc = await this.collection.doc(page.cursor).get();
      if (cursorDoc.exists) paged = paged.startAfter(cursorDoc);
    }
    const snap = await paged.limit(page.limit + 1).get();
    const docs = snap.docs.slice(0, page.limit);
    const hasMore = snap.docs.length > page.limit;
    return {
      items: semAniversarios(docs.map((doc) => withDefaults(doc.data()))),
      nextCursor: hasMore ? (docs.at(-1)?.id ?? null) : null,
      hasMore,
    };
  }

  async listDistinctLocations(tenantId: string): Promise<string[]> {
    const snap = await this.db
      .collection(COLLECTION)
      .where('tenantId', '==', tenantId)
      .select('local')
      .get();
    const seen = new Map<string, string>();
    for (const doc of snap.docs) {
      const raw = doc.get('local');
      if (typeof raw !== 'string' || !raw.trim()) continue;
      const local = normalizeEventLocation(raw).trim();
      const key = eventLocationKey(local);
      if (!seen.has(key)) seen.set(key, local);
    }
    return [...seen.values()];
  }

  async renameLocation(tenantId: string, from: string, to: string): Promise<number> {
    const fromKey = eventLocationKey(from);
    const snap = await this.db
      .collection(COLLECTION)
      .where('tenantId', '==', tenantId)
      .select('local')
      .get();
    const targets = snap.docs.filter((doc) => {
      const raw = doc.get('local');
      return typeof raw === 'string' && eventLocationKey(normalizeEventLocation(raw)) === fromKey;
    });
    // Só o campo `local` muda: `updatedAt` fica como está, porque a
    // confirmação de presença da Sessão depende dele (ver presencaIndispensavel).
    for (let i = 0; i < targets.length; i += 400) {
      const batch = this.db.batch();
      for (const doc of targets.slice(i, i + 400)) batch.update(doc.ref, { local: to });
      await batch.commit();
    }
    return targets.length;
  }

  async create(event: Event): Promise<void> {
    await this.collection
      .doc(event.id)
      .set({ ...event, local: normalizeEventLocation(event.local) });
  }

  async update(event: Event): Promise<void> {
    await this.collection.doc(event.id).set(event);
  }

  async hardDelete(id: string): Promise<void> {
    await this.collection.doc(id).delete();
  }
}

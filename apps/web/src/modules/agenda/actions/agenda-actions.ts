'use server';

import { invalidarSitePublico } from '@/lib/public-site/invalidar-site-publico';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import * as Sentry from '@sentry/nextjs';
import {
  announcementSchema,
  BRAZIL_TIME_ZONE,
  errorToLogContext,
  EVENT_KIND_LABELS,
  eventSchema,
  logger,
  newsSchema,
  parseBrazilDateTimeLocal,
  type SessionAccessKind,
  type SessionType,
  type SessionWorkDegree,
  VL6_LODGE_LOCATION,
} from '@vl6/shared';
import { requirePermission, type AttendanceResponse, type Event } from '@vl6/domain';
import { createServerContainer, type ServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import {
  resolveArchiveItem,
  type ResolvedArchiveItem,
} from '@/modules/archive/lib/resolve-archive-item';
import { parseArchiveItemId } from '@/modules/archive/lib/archive-item-id';
import { notifyAllActiveUsers } from '@/modules/notification/lib/notify-all-active-users';
import { uploadEventCover, validateEventCoverFile } from '@/lib/agenda/event-cover-upload';
import { scrapeNewsMetadata } from '@/lib/content/scrape-news-metadata';
import { toggleAnnouncementPublishedAction } from '@/modules/content/actions/content-actions';
import { toggleNewsPublishedWithArchiveAction } from '@/modules/content/actions/news-publish-with-archive-action';
import { appendGalleryImages } from '@/modules/content/lib/news-gallery-html';
import { syncNewsMediaToArchive } from '@/lib/content/sync-news-media-to-archive';

export interface AgendaActionState {
  error: string | null;
  success?: string;
}

/**
 * Fan-out "Agenda da Loja → Google Agenda" — dispara ao criar/editar um
 * evento VL6, mas nunca pode impedir a criação/edição em si: uma falha aqui
 * (token expirado, API do Google fora do ar) só é registrada em
 * observabilidade, nunca propagada pro admin que só queria salvar o evento.
 */
async function syncEventToConnectedGoogleCalendars(
  container: ServerContainer,
  tenantId: string,
  event: Event,
): Promise<void> {
  try {
    const { failedUserIds } = await container.useCases.syncVl6EventToAllConnectedUsers.execute(
      tenantId,
      event,
    );
    if (failedUserIds.length > 0) {
      logger.error('Falha ao sincronizar evento VL6 com o Google Agenda de alguns Irmãos', {
        route: 'syncEventToConnectedGoogleCalendars',
        eventId: event.id,
        failedUserIds,
      });
    }
  } catch (error) {
    logger.error('Falha inesperada no fan-out Loja → Google Agenda', {
      route: 'syncEventToConnectedGoogleCalendars',
      eventId: event.id,
      ...errorToLogContext(error),
    });
    Sentry.captureException(error, {
      tags: { route: 'syncEventToConnectedGoogleCalendars', eventId: event.id },
    });
  }
}

/**
 * Avisa (notificação interna) cada Irmão com a Agenda da Loja sincronizada
 * ao Google sempre que um evento é criado — mesma proteção do fan-out
 * acima: nunca pode impedir a criação do evento em si.
 */
async function notifyConnectedUsersOfNewEvent(
  container: ServerContainer,
  tenantId: string,
  event: Event,
): Promise<void> {
  try {
    await container.useCases.notifyConnectedUsersOfNewVl6Event.execute(tenantId, event);
  } catch (error) {
    logger.error('Falha inesperada ao notificar Irmãos sobre novo evento VL6', {
      route: 'notifyConnectedUsersOfNewEvent',
      eventId: event.id,
      ...errorToLogContext(error),
    });
    Sentry.captureException(error, {
      tags: { route: 'notifyConnectedUsersOfNewEvent', eventId: event.id },
    });
  }
}

function formatEventDateTime(date: Date): string {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: BRAZIL_TIME_ZONE,
  }).format(date);
}

/**
 * Gatilhos imediatos da Central de Avisos (docs/architecture) — sempre
 * roda DEPOIS que `createEvent`/`updateEvent`/`deleteEvent` já teve
 * sucesso, nunca impede a ação em si. Audiência: todos os usuários ativos
 * do tenant — diferente do fan-out específico do Google Agenda acima
 * (`notifyConnectedUsersOfNewEvent`), que só alcança quem sincronizou.
 */
async function notifyEventCreated(
  container: ServerContainer,
  tenantId: string,
  event: Event,
): Promise<void> {
  // Título sempre dizia "Nova Sessão" mesmo pra Eventos comuns (curso,
  // palestra, confraternização etc.) — usa o rótulo do Tipo real, achado
  // ao investigar por que um "Almoço Sertanejo" (Confraternização) chegou
  // anunciado como Sessão na Central de Notificações.
  await notifyAllActiveUsers(container, tenantId, {
    tipo: 'event',
    titulo: `Novo(a) ${EVENT_KIND_LABELS[event.tipo]}: ${event.titulo}`,
    mensagem: `${formatEventDateTime(event.dataInicio)} · ${event.local}`,
    link: '/agenda',
  });
}

async function notifyEventRescheduled(
  container: ServerContainer,
  tenantId: string,
  before: Event,
  after: Event,
): Promise<void> {
  const changedDate = before.dataInicio.getTime() !== after.dataInicio.getTime();
  const changedLocal = before.local !== after.local;
  if (!changedDate && !changedLocal) return;

  await notifyAllActiveUsers(container, tenantId, {
    tipo: 'event',
    titulo: `${EVENT_KIND_LABELS[after.tipo]} alterada(o): ${after.titulo}`,
    mensagem: `Nova data/local: ${formatEventDateTime(after.dataInicio)} · ${after.local}`,
    link: '/agenda',
    priority: 'attention',
  });
}

async function notifyEventCancelled(
  container: ServerContainer,
  tenantId: string,
  event: Event,
): Promise<void> {
  await notifyAllActiveUsers(container, tenantId, {
    tipo: 'event',
    titulo: `${event.tipo === 'sessao' ? 'Sessão' : EVENT_KIND_LABELS[event.tipo]} cancelada(o): ${event.titulo}`,
    mensagem: `Estava marcada para ${formatEventDateTime(event.dataInicio)} · ${event.local}.`,
    link: '/agenda',
    priority: 'urgent',
  });
}

/**
 * Extrai a capa do FormData e sobe pro Blob se um arquivo novo foi
 * selecionado (`capaImagem`) — nunca impede o resto do salvamento em caso
 * de sucesso, mas retorna erro cedo se a validação falhar. Sem arquivo
 * novo: mantém a capa atual (`currentCapaUrl`), a menos que "Remover
 * imagem atual" (`removerCapa`) tenha sido marcado.
 */
async function resolveEventCoverUrl(
  formData: FormData,
  tenantId: string,
  currentCapaUrl: string | null,
): Promise<{ capaUrl: string | null; error: string | null }> {
  const file = formData.get('capaImagem');
  if (file instanceof File && file.size > 0) {
    const validationError = validateEventCoverFile(file);
    if (validationError) return { capaUrl: currentCapaUrl, error: validationError };
    try {
      const capaUrl = await uploadEventCover(file, tenantId);
      return { capaUrl, error: null };
    } catch (error) {
      logger.error('Falha ao enviar imagem de capa do evento para o storage', {
        route: 'resolveEventCoverUrl',
        ...errorToLogContext(error),
      });
      Sentry.captureException(error, { tags: { route: 'resolveEventCoverUrl' } });
      return {
        capaUrl: currentCapaUrl,
        error: 'Não foi possível enviar a imagem de capa. Tente novamente em instantes.',
      };
    }
  }
  if (formData.get('removerCapa') === 'on') return { capaUrl: null, error: null };
  // Capa vinda da importação do site VL6 (`importEventContentFromVl6Action`)
  // — URL externa (og:image), sem passar pelo upload no Blob, mesmo padrão
  // já usado pra `imagemCapaUrl` na importação de Notícias.
  const externalUrl = formData.get('capaUrlExterna');
  if (typeof externalUrl === 'string' && externalUrl.trim()) {
    try {
      return { capaUrl: new URL(externalUrl.trim()).toString(), error: null };
    } catch {
      // URL inválida — ignora e mantém a capa atual, sem barrar o resto do salvamento.
    }
  }
  return { capaUrl: currentCapaUrl, error: null };
}

function parseEventForm(formData: FormData, capaUrl: string | null) {
  const capacidadeMaxima = formData.get('capacidadeMaxima');
  const dataInicioRaw = formData.get('dataInicio');
  const dataFimRaw = formData.get('dataFim');
  const tipo = formData.get('tipo');
  const isSessao = tipo === 'sessao';
  const isRecesso = tipo === 'recesso';
  const agendaContextRaw = String(formData.get('agendaContext') || 'loja');
  const agendaContext =
    agendaContextRaw === 'paramaconica' || agendaContextRaw === 'outro' ? agendaContextRaw : 'loja';
  const paramasonicEntityIdRaw = String(formData.get('paramasonicEntityId') || '').trim();

  // Campos de classificação da Sessão só existem no formulário quando
  // `tipo === 'sessao'` (ver `EventForm`) — fora disso ficam sempre `null`,
  // nunca herdados de um envio anterior.
  const isJointSession = isSessao && formData.get('isJointSession') === 'on';
  const lodgeNomes = formData.getAll('lodgeNome').map(String);
  const lodgeNumeros = formData.getAll('lodgeNumero').map(String);
  const lodgeOrientes = formData.getAll('lodgeOriente').map(String);
  const lodgePotencias = formData.getAll('lodgePotencia').map(String);
  const lodgeObservacoes = formData.getAll('lodgeObservacao').map(String);
  const participatingLodges = isJointSession
    ? lodgeNomes
        .map((nome, index) => ({
          nome,
          numero: lodgeNumeros[index] || null,
          oriente: lodgeOrientes[index] || null,
          potencia: lodgePotencias[index] || null,
          observacao: lodgeObservacoes[index] || null,
        }))
        .filter((lodge) => lodge.nome.trim())
    : [];

  return eventSchema.parse({
    tipo,
    agendaContext,
    paramasonicEntityId:
      agendaContext === 'paramaconica' && paramasonicEntityIdRaw ? paramasonicEntityIdRaw : null,
    titulo: formData.get('titulo'),
    descricao: formData.get('descricao') || null,
    local: isRecesso ? String(formData.get('local') || VL6_LODGE_LOCATION) : formData.get('local'),
    dataInicio: typeof dataInicioRaw === 'string' ? parseBrazilDateTimeLocal(dataInicioRaw) : null,
    dataFim:
      typeof dataFimRaw === 'string' && dataFimRaw ? parseBrazilDateTimeLocal(dataFimRaw) : null,
    exigeConfirmacaoPresenca: !isRecesso && formData.get('exigeConfirmacaoPresenca') === 'on',
    capacidadeMaxima: !isRecesso && capacidadeMaxima ? capacidadeMaxima : null,
    traje: formData.get('traje') || null,
    chegadaSugerida: formData.get('chegadaSugerida') || null,
    observacoes: formData.get('observacoes') || null,
    arquivosRelacionados: formData.getAll('arquivosRelacionados').map(String),
    sessionType: isSessao ? formData.get('sessionType') || null : null,
    sessionNature: isSessao ? formData.get('sessionNature') || null : null,
    degreeWork: isSessao ? formData.get('degreeWork') || null : null,
    access: isSessao ? formData.get('access') || null : null,
    isJointSession,
    participatingLodges,
    capaUrl,
  });
}

async function saveNewEvent(
  workspace: boolean,
  _prevState: AgendaActionState,
  formData: FormData,
): Promise<AgendaActionState> {
  const session = await requireSession();
  requirePermission(session.authContext, 'event:create');
  if (workspace) requirePermission(session.authContext, 'event:read');

  const { capaUrl, error: coverError } = await resolveEventCoverUrl(
    formData,
    session.authContext.tenantId,
    null,
  );
  if (coverError) return { error: coverError };

  let input;
  try {
    input = parseEventForm(formData, capaUrl);
  } catch {
    return { error: 'Dados inválidos. Verifique os campos obrigatórios e as datas.' };
  }

  const container = createServerContainer();
  const result = await container.useCases.createEvent.execute(session.authContext, input);
  if (!result.ok) return { error: result.error.message };

  // Rascunho da Gestão VL6 (rota paralela): registra sem avisar ninguém e
  // sem sincronizar agenda externa. Complementar e publicar depois, na ficha.
  const rascunho = formData.get('rascunho') === '1';
  if (!rascunho) {
    await syncEventToConnectedGoogleCalendars(
      container,
      session.authContext.tenantId,
      result.value,
    );
    await notifyConnectedUsersOfNewEvent(container, session.authContext.tenantId, result.value);
    await notifyEventCreated(container, session.authContext.tenantId, result.value);
  }

  revalidatePath('/admin/conteudo/agenda');
  invalidarSitePublico('agenda');
  if (workspace) redirect(`/admin/publicacoes/${result.value.id}`);
  redirect('/admin/conteudo/agenda');
}

async function saveEvent(
  workspace: boolean,
  eventId: string,
  _prevState: AgendaActionState,
  formData: FormData,
): Promise<AgendaActionState> {
  const session = await requireSession();
  requirePermission(session.authContext, 'event:update');
  if (workspace) requirePermission(session.authContext, 'event:read');

  const container = createServerContainer();
  const before = await container.repositories.event.findById(eventId);
  if (!before || before.tenantId !== session.authContext.tenantId || before.deletedAt)
    return { error: 'Acontecimento não encontrado.' };

  const { capaUrl, error: coverError } = await resolveEventCoverUrl(
    formData,
    session.authContext.tenantId,
    before?.capaUrl ?? null,
  );
  if (coverError) return { error: coverError };

  let input;
  try {
    input = parseEventForm(formData, capaUrl);
    // Estes campos são mantidos na distribuição/classificação da Ficha, não neste formulário.
    input.exibirNaLinhaDoTempo = before.exibirNaLinhaDoTempo;
    input.nivelAcesso = before.nivelAcesso;
  } catch {
    return { error: 'Dados inválidos. Verifique os campos obrigatórios e as datas.' };
  }

  const result = await container.useCases.updateEvent.execute(session.authContext, eventId, input);
  if (!result.ok) return { error: result.error.message };

  await syncEventToConnectedGoogleCalendars(container, session.authContext.tenantId, result.value);
  if (before) {
    await notifyEventRescheduled(container, session.authContext.tenantId, before, result.value);
  }

  revalidatePath('/admin/conteudo/agenda');
  revalidatePath(`/admin/conteudo/agenda/${eventId}`);
  invalidarSitePublico('agenda');
  if (workspace) {
    revalidatePath(`/admin/publicacoes/${eventId}`);
    revalidatePath('/admin/publicacoes');
    invalidarSitePublico('agenda');
    return { error: null, success: 'Acontecimento salvo.' };
  }
  redirect(`/admin/conteudo/agenda/${eventId}`);
}

export async function deleteEventAction(eventId: string): Promise<void> {
  const session = await requireSession();
  const container = createServerContainer();
  const result = await container.useCases.deleteEvent.execute(session.authContext, eventId);
  if (!result.ok) throw new Error(result.error.message);

  await notifyEventCancelled(container, session.authContext.tenantId, result.value);

  revalidatePath('/admin/conteudo/agenda');
  invalidarSitePublico('agenda');
}

export async function hardDeleteEventAction(eventId: string): Promise<void> {
  const session = await requireSession();
  const container = createServerContainer();
  const result = await container.useCases.hardDeleteEvent.execute(session.authContext, eventId);
  if (!result.ok) throw new Error(result.error.message);

  revalidatePath('/admin/conteudo/agenda');
  invalidarSitePublico('agenda');
}

export interface ReclassifySessionActionState {
  error: string | null;
}

/** Painel de revisão em lote — corrige a classificação de uma Sessão pendente sem abrir a edição completa do Evento. */
export async function reclassifySessionAction(
  eventId: string,
  _prevState: ReclassifySessionActionState,
  formData: FormData,
): Promise<ReclassifySessionActionState> {
  const session = await requireSession();
  const container = createServerContainer();

  const sessionType = formData.get('sessionType');
  const sessionNature = formData.get('sessionNature');
  if (!sessionType || !sessionNature) {
    return { error: 'Escolha o Tipo e a Natureza da Sessão.' };
  }

  const degreeWork = formData.get('degreeWork');
  const access = formData.get('access');

  const result = await container.useCases.reclassifySession.execute(session.authContext, eventId, {
    sessionType: String(sessionType) as SessionType,
    sessionNature: String(sessionNature),
    degreeWork: degreeWork ? (String(degreeWork) as SessionWorkDegree) : null,
    access: access ? (String(access) as SessionAccessKind) : null,
  });
  if (!result.ok) return { error: result.error.message };

  revalidatePath('/admin/conteudo/agenda/revisao');
  revalidatePath('/admin/conteudo/agenda');
  invalidarSitePublico('agenda');
  return { error: null };
}

/** Arquivos do Acervo VL6 anexados a um evento, resolvidos a partir dos IDs compostos gravados nele — sem duplicar nenhum registro de origem. */
export async function getEventAttachmentsAction(eventId: string): Promise<ResolvedArchiveItem[]> {
  const session = await requireSession();
  const container = createServerContainer();

  const event = await container.repositories.event.findById(eventId);
  if (!event || event.tenantId !== session.authContext.tenantId) return [];

  const resolved = await Promise.all(
    (event.arquivosRelacionados ?? []).map((compositeId) =>
      resolveArchiveItem(compositeId, session.authContext, container),
    ),
  );
  return resolved.filter((item): item is ResolvedArchiveItem => item !== null);
}

/**
 * Resolve uma referência colada pelo Administrador (URL de `/acervo/item/…`
 * ou o ID composto puro) num item real do Acervo — usado pelo picker de
 * anexos do formulário de evento pra mostrar uma prévia antes de confirmar.
 */
export async function resolveAcervoItemAction(
  rawInput: string,
): Promise<{ ok: true; item: ResolvedArchiveItem } | { ok: false; error: string }> {
  const session = await requireSession();
  const container = createServerContainer();

  const marker = '/acervo/item/';
  const markerIndex = rawInput.indexOf(marker);
  const compositeId = (
    markerIndex >= 0 ? rawInput.slice(markerIndex + marker.length) : rawInput
  ).trim();

  if (!parseArchiveItemId(compositeId)) {
    return { ok: false, error: 'Link ou ID do Acervo inválido.' };
  }

  const item = await resolveArchiveItem(compositeId, session.authContext, container);
  if (!item) {
    return { ok: false, error: 'Item não encontrado no Acervo (ou sem permissão de acesso).' };
  }
  return { ok: true, item };
}

export type ImportEventContentFromVl6Result =
  | { ok: true; titulo: string; descricao: string | null; capaUrl: string | null }
  | { ok: false; error: string };

/**
 * Pré-preenche Título/Descrição/Capa do formulário de Evento a partir de um
 * post já publicado em vl6.com.br — reaproveita o mesmo scraper de Open
 * Graph da importação de Notícias (`scrapeNewsMetadata`): só título, resumo
 * curto e imagem de capa, nunca o texto integral do post (o site é Wix,
 * renderizado via JS — o HTML que o servidor recebe não traz o corpo
 * completo do artigo, só os metadados usados pra pré-visualização em redes
 * sociais). O Administrador revisa/completa a Descrição antes de salvar.
 */
export async function importEventContentFromVl6Action(
  url: string,
): Promise<ImportEventContentFromVl6Result> {
  await requireSession();

  const scraped = await scrapeNewsMetadata(url);
  if (!scraped.ok) return { ok: false, error: scraped.error };

  let capaUrl: string | null = null;
  if (scraped.image) {
    try {
      capaUrl = new URL(scraped.image).toString();
    } catch {
      capaUrl = null;
    }
  }

  return { ok: true, titulo: scraped.title, descricao: scraped.description, capaUrl };
}

/** Status de presença do usuário atual num evento VL6 — usado pelo resumo leve do painel de detalhes da Minha Agenda. */
export async function getMyAttendanceStatusAction(
  eventId: string,
): Promise<'confirmado' | 'recusado' | 'pendente' | null> {
  const session = await requireSession();
  const container = createServerContainer();

  const member = await container.repositories.member.findByUserId(
    session.authContext.tenantId,
    session.authContext.uid,
  );
  if (!member) return null;

  const attendance = await container.repositories.eventAttendance.findByEventAndMember(
    eventId,
    member.id,
  );
  return attendance?.statusPresenca ?? null;
}

export async function confirmAttendanceAction(
  eventId: string,
  resposta: AttendanceResponse,
): Promise<void> {
  const session = await requireSession();
  const container = createServerContainer();
  const result = await container.useCases.confirmAttendance.execute(
    session.authContext,
    eventId,
    resposta,
  );
  if (!result.ok) throw new Error(result.error.message);

  revalidatePath('/agenda');
  revalidatePath(`/eventos/${eventId}`);
  revalidatePath(`/presenca/${eventId}`);
  revalidatePath(`/admin/conteudo/agenda/${eventId}`);
  revalidatePath('/admin/novo/teste-irmao/agenda');
  revalidatePath('/admin/novo/teste-irmao');
}

export async function createEventAction(state: AgendaActionState, formData: FormData) {
  return saveNewEvent(false, state, formData);
}
export async function updateEventAction(
  eventId: string,
  state: AgendaActionState,
  formData: FormData,
) {
  return saveEvent(false, eventId, state, formData);
}
export async function createWorkspaceEventAction(state: AgendaActionState, formData: FormData) {
  return saveNewEvent(true, state, formData);
}
export async function updateWorkspaceEventAction(
  eventId: string,
  state: AgendaActionState,
  formData: FormData,
) {
  return saveEvent(true, eventId, state, formData);
}

function stepsSlugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function stepsEscapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Fatia 1B: publicar de dentro do Evento, em passos.
 * Registrar uma vez; do mesmo Evento saem agenda e presença, notícia no
 * Portal e no Site, aviso aos Irmãos e chamado de WhatsApp (texto gerado
 * na tela). Rascunho guarda Evento, notícia e aviso sem avisar ninguém;
 * só a confirmação final publica e notifica, reutilizando as ações
 * existentes de publicação de notícia e aviso.
 */
export async function publishEventFromStepsAction(
  _prevState: AgendaActionState,
  formData: FormData,
): Promise<AgendaActionState> {
  const session = await requireSession();
  const ctx = session.authContext;
  requirePermission(ctx, 'event:create');
  requirePermission(ctx, 'event:read');

  const publish = formData.get('intent') === 'publicar';
  const wantAgenda = formData.get('destinoAgenda') === '1';
  const wantNews = formData.get('destinoNoticia') === '1';
  const wantAnnouncement = formData.get('destinoAviso') === '1';
  if (wantNews) {
    requirePermission(ctx, 'news:create');
    if (publish) requirePermission(ctx, 'news:publish');
  }
  if (wantAnnouncement) {
    requirePermission(ctx, 'announcement:create');
    if (publish) requirePermission(ctx, 'announcement:publish');
  }

  const titulo = String(formData.get('titulo') || '').trim();
  const descricao = String(formData.get('descricao') || '').trim();
  const destaques = String(formData.get('destaques') || '').trim();
  const legendaCapa = String(formData.get('legendaCapa') || '').trim();
  let fotoUrls: string[] = [];
  try {
    const parsed = JSON.parse(String(formData.get('fotoUrls') || '[]'));
    if (Array.isArray(parsed)) {
      fotoUrls = parsed.filter(
        (url): url is string => typeof url === 'string' && /^https?:\/\//.test(url),
      );
    }
  } catch {
    fotoUrls = [];
  }
  const capaRaw = String(formData.get('capaUrl') || '').trim();
  const capaUrl = fotoUrls.includes(capaRaw) ? capaRaw : (fotoUrls[0] ?? null);

  let eventInput;
  try {
    const dataInicioRaw = formData.get('dataInicio');
    eventInput = eventSchema.parse({
      tipo: formData.get('tipo'),
      titulo,
      descricao: [descricao, destaques].filter(Boolean).join('\n\n') || null,
      local: formData.get('local'),
      dataInicio:
        typeof dataInicioRaw === 'string' ? parseBrazilDateTimeLocal(dataInicioRaw) : null,
      dataFim: null,
      // Registro do que já aconteceu: nunca pede confirmação de presença.
      exigeConfirmacaoPresenca: false,
      capacidadeMaxima: null,
      traje: null,
      chegadaSugerida: null,
      observacoes: legendaCapa || null,
      arquivosRelacionados: [],
      capaUrl,
      sessionType: formData.get('tipo') === 'sessao' ? 'ordinaria' : null,
      sessionNature: formData.get('tipo') === 'sessao' ? 'regular' : null,
    });
  } catch {
    return { error: 'Dados inválidos. Verifique título, data, local e relato.' };
  }
  if (wantNews && descricao.length < 10) {
    return { error: 'Escreva o relato do Evento para gerar a notícia.' };
  }

  const container = createServerContainer();
  const eventResult = await container.useCases.createEvent.execute(ctx, eventInput);
  if (!eventResult.ok) return { error: eventResult.error.message };
  const event = eventResult.value;

  let newsId: string | null = null;
  if (wantNews) {
    const paragraphs = descricao
      .split(/\n{2,}/)
      .map((part) => `<p>${stepsEscapeHtml(part.trim()).replace(/\n/g, '<br />')}</p>`)
      .join('\n');
    const conteudoHtml = appendGalleryImages(paragraphs, fotoUrls);
    try {
      const newsInput = newsSchema.parse({
        titulo,
        subtitulo: destaques || null,
        slug: stepsSlugify(titulo) || 'noticia',
        imagemCapaUrl: capaUrl,
        conteudoHtml,
        categoria: 'Notícias',
        destaque: false,
        destaquePrincipal: false,
        eventId: event.id,
        publicarPortalPublico: true,
        conteudoPublicoHtml: null,
        dataPublicacao: event.dataInicio,
      });
      const newsResult = await container.useCases.createNews.execute(ctx, newsInput);
      if (!newsResult.ok) {
        return {
          error: `Evento registrado, mas a notícia não foi criada: ${newsResult.error.message} Continue na ficha do Evento.`,
        };
      }
      newsId = newsResult.value.id;
      await syncNewsMediaToArchive({
        container,
        authContext: ctx,
        news: newsResult.value,
        sourceUrl: null,
      });
    } catch {
      return {
        error: 'Evento registrado, mas a notícia não foi criada. Continue na ficha do Evento.',
      };
    }
  }

  let announcementId: string | null = null;
  if (wantAnnouncement) {
    try {
      const announcementInput = announcementSchema.parse({
        eventId: event.id,
        titulo: `Notícia publicada: ${titulo}`.slice(0, 150),
        descricao:
          destaques ||
          `A notícia de ${titulo} já está publicada no Portal do Irmão e no Site da Loja.`,
        prioridade: 'media',
        destacar: false,
        dataExpiracao: null,
        notificarIrmaos: true,
        requiresAcknowledgement: false,
      });
      const announcementResult = await container.useCases.createAnnouncement.execute(
        ctx,
        announcementInput,
      );
      if (!announcementResult.ok) {
        return {
          error: `Evento registrado, mas o aviso não foi criado: ${announcementResult.error.message} Continue na ficha do Evento.`,
        };
      }
      announcementId = announcementResult.value.id;
    } catch {
      return {
        error: 'Evento registrado, mas o aviso não foi criado. Continue na ficha do Evento.',
      };
    }
  }

  if (publish) {
    try {
      if (wantAgenda) {
        await syncEventToConnectedGoogleCalendars(container, ctx.tenantId, event);
        await notifyConnectedUsersOfNewEvent(container, ctx.tenantId, event);
        await notifyEventCreated(container, ctx.tenantId, event);
      }
      if (newsId) await toggleNewsPublishedWithArchiveAction(newsId, true);
      if (announcementId) await toggleAnnouncementPublishedAction(announcementId, true);
    } catch (error) {
      logger.error('Falha ao publicar a partir do Evento em passos', {
        route: 'publishEventFromStepsAction',
        eventId: event.id,
        ...errorToLogContext(error),
      });
      Sentry.captureException(error, {
        tags: { route: 'publishEventFromStepsAction', eventId: event.id },
      });
      revalidatePath(`/admin/publicacoes/${event.id}`);
      invalidarSitePublico();
      return {
        error:
          'O Evento foi registrado, mas a publicação não concluiu. Confira a situação na ficha antes de tentar novamente.',
      };
    }
  }

  revalidatePath('/admin/conteudo/agenda');
  revalidatePath('/admin/publicacoes');
  revalidatePath(`/admin/publicacoes/${event.id}`);
  revalidatePath('/admin/novo');
  revalidatePath('/admin/novo/teste-irmao/agenda');
  revalidatePath('/admin/novo/teste-irmao/avisos');
  revalidatePath('/admin/novo/teste-irmao/palavra-e-noticias');
  revalidatePath('/noticias');
  invalidarSitePublico();
  redirect(`/admin/publicacoes/${event.id}`);
}

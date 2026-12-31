import 'server-only';
import { Timestamp } from 'firebase-admin/firestore';
import { announcementSchema, errorToLogContext, logger } from '@vl6/shared';
import {
  type AgendamentoPublicacao,
  type AuthContext,
  type DestinosDoAcontecimento,
  type Event,
} from '@vl6/domain';
import type { ServerContainer } from '@vl6/infra';
import { reconcileOnePublishedNewsArchive } from '@/lib/content/reconcile-news-archive';
import { syncNewsToPublicPortal } from '@/lib/content/wix-public-sync';
import { buildAnnouncementDraft } from '@/modules/admin/lib/announcement-draft';
import { syncEventToConnectedGoogleCalendars } from '@/modules/agenda/lib/sincronizar-google';
import { publicarAviso, publicarNoticia } from '@/modules/content/lib/publicar-conteudo';
import { ficaEmRascunho, itensDoAcervo, normalizarDestinos, principal } from './destinos';

/** Tudo o que pertence ao acontecimento, lido por ele, sem varrer coleções inteiras. */
export async function carregarConteudoDoAcontecimento(
  container: ServerContainer,
  tenantId: string,
  eventId: string,
) {
  const [noticias, avisos, acervo] = await Promise.all([
    container.repositories.news.listByEventIds(tenantId, [eventId]),
    container.repositories.announcement.listByEventIds(tenantId, [eventId]),
    container.repositories.archiveItem.findByEventId(eventId),
  ]);
  return {
    noticias,
    avisos,
    acervo: itensDoAcervo(acervo.filter((item) => item.tenantId === tenantId)),
  };
}

type CamposDaPublicacao = Pick<Event, 'rascunho' | 'exibirNaAgenda' | 'agendamentoPublicacao'>;

/** Só os campos da publicação, com auditoria, sem regravar os dados da ficha. */
export async function gravarPublicacaoDoAcontecimento(
  container: ServerContainer,
  ctx: AuthContext,
  eventId: string,
  campos: Partial<CamposDaPublicacao>,
): Promise<void> {
  const ref = container.db.collection('events').doc(eventId);
  const auditoria = container.db.collection('auditLogs').doc();
  await container.db.runTransaction(async (transaction) => {
    const snap = await transaction.get(ref);
    if (!snap.exists || snap.get('tenantId') !== ctx.tenantId || snap.get('deletedAt')) {
      throw new Error('Acontecimento não encontrado.');
    }
    const anterior = Object.fromEntries(
      Object.keys(campos).map((campo) => [campo, snap.get(campo) ?? null]),
    );
    const timestamp = Timestamp.now();
    transaction.update(ref, { ...campos, updatedAt: timestamp, updatedBy: ctx.uid });
    transaction.set(auditoria, {
      tenantId: ctx.tenantId,
      entidade: 'events',
      entidadeId: eventId,
      acao: 'update',
      usuarioId: ctx.uid,
      ip: null,
      dispositivo: null,
      valorAnterior: anterior,
      valorNovo: campos,
      timestamp,
    });
  });
}

/** Texto do aviso quando ninguém escreveu um: chamada para o que vem, notícia para o que passou. */
async function criarAviso(
  container: ServerContainer,
  ctx: AuthContext,
  event: Event,
  notificar: boolean,
  temNoticia: boolean,
): Promise<string> {
  const futuro = event.dataInicio.getTime() > Date.now();
  const rascunho = buildAnnouncementDraft(event);
  const input = announcementSchema.parse({
    eventId: event.id,
    titulo: (futuro || !temNoticia ? event.titulo : `Notícia publicada: ${event.titulo}`).slice(
      0,
      150,
    ),
    descricao: futuro
      ? rascunho.descricao
      : temNoticia
        ? `A notícia de ${event.titulo} já está publicada no Portal do Irmão.`
        : `O registro de ${event.titulo} já está no Portal do Irmão.`,
    prioridade: 'media',
    destacar: false,
    dataExpiracao: futuro ? new Date(`${rascunho.dataExpiracao}T23:59:59-03:00`) : null,
    notificarIrmaos: notificar,
    requiresAcknowledgement: false,
  });
  const criado = await container.useCases.createAnnouncement.execute(ctx, input);
  if (!criado.ok) throw new Error(criado.error.message);
  return criado.value.id;
}

/**
 * Aplica as escolhas de "Onde sai" de uma vez. Cada lugar é independente: se
 * um falhar, os outros continuam e a falha volta em `erros`, para a ficha
 * mostrar o que realmente aconteceu. O que já está como pedido não é tocado,
 * então repetir a publicação não duplica nada nem notifica de novo.
 */
export async function publicarAcontecimento(
  container: ServerContainer,
  ctx: AuthContext,
  event: Event,
  escolhas: DestinosDoAcontecimento,
): Promise<{ erros: string[] }> {
  const destinos = normalizarDestinos(escolhas);
  const erros: string[] = [];
  const tentar = async (lugar: string, passo: () => Promise<void>) => {
    try {
      await passo();
    } catch (error) {
      erros.push(
        `${lugar}: ${error instanceof Error ? error.message : 'não foi possível concluir.'}`,
      );
      logger.error('Falha ao publicar acontecimento', {
        route: 'publicarAcontecimento',
        eventId: event.id,
        lugar,
        ...errorToLogContext(error),
      });
    }
  };

  const conteudo = await carregarConteudoDoAcontecimento(container, ctx.tenantId, event.id);
  const noticia = principal(conteudo.noticias);
  const aviso = principal(conteudo.avisos);

  await tentar('Agenda', async () => {
    const campos = {
      rascunho: ficaEmRascunho(destinos),
      exibirNaAgenda: destinos.agenda,
      agendamentoPublicacao: null,
    };
    await gravarPublicacaoDoAcontecimento(container, ctx, event.id, campos);
    await syncEventToConnectedGoogleCalendars(container, ctx.tenantId, { ...event, ...campos });
  });

  await tentar('Notícias do Portal', async () => {
    if (!noticia) {
      if (destinos.noticia) throw new Error('escreva o relato antes de publicar.');
      return;
    }
    const mudouSite = destinos.noticia && Boolean(noticia.foraDoSite) === destinos.site;
    if (mudouSite) {
      await container.repositories.news.update({
        ...noticia,
        foraDoSite: !destinos.site,
        updatedAt: new Date(),
        updatedBy: ctx.uid,
      });
    }
    if (noticia.publicado !== destinos.noticia) {
      const publicada = await publicarNoticia(container, ctx, noticia.id, destinos.noticia);
      if (destinos.noticia) {
        // Fotos da matéria entram no Acervo; falha aqui é refeita pela rotina diária.
        await reconcileOnePublishedNewsArchive(container, ctx, publicada, [event]);
      }
    } else if (mudouSite) {
      await syncNewsToPublicPortal(container, noticia.id);
    }
  });

  await tentar('Acervo e Galeria', async () => {
    if (!destinos.acervo) return;
    if (conteudo.acervo.length === 0) throw new Error('envie as fotos antes de publicar.');
    for (const item of conteudo.acervo) {
      // Item já publicado só volta aqui se recebeu arquivos novos.
      if (item.publicacaoStatus === 'publicado') {
        const midias = await container.repositories.archiveMedia.findByArchiveItemId(item.id);
        if (!midias.some((m) => !m.deletedAt && m.publicacaoStatus !== 'publicado')) continue;
      }
      const result = await container.useCases.publishArchiveItem.execute(ctx, item.id);
      if (!result.ok) throw new Error(result.error.message);
    }
  });

  await tentar('Aviso aos Irmãos', async () => {
    if (!destinos.aviso) {
      if (aviso?.publicado) await publicarAviso(container, ctx, aviso.id, false);
      return;
    }
    if (aviso?.publicado) return;
    let avisoId = aviso?.id ?? null;
    if (!aviso) {
      avisoId = await criarAviso(
        container,
        ctx,
        event,
        destinos.notificarIrmaos,
        destinos.noticia && Boolean(noticia),
      );
    } else if (aviso.notificarIrmaos !== destinos.notificarIrmaos) {
      await container.repositories.announcement.update({
        ...aviso,
        notificarIrmaos: destinos.notificarIrmaos,
        updatedAt: new Date(),
        updatedBy: ctx.uid,
      });
    }
    if (avisoId) await publicarAviso(container, ctx, avisoId, true);
  });

  return { erros };
}

/** Execução em curso há mais tempo que isto é considerada interrompida. */
const EXECUCAO_EXPIRA_MS = 10 * 60 * 1000;

/** Reserva a execução para esta visita; outra visita ao mesmo tempo não publica de novo. */
async function reservar(
  container: ServerContainer,
  eventId: string,
  now: Date,
): Promise<AgendamentoPublicacao | null> {
  const ref = container.db.collection('events').doc(eventId);
  return container.db.runTransaction(async (transaction) => {
    const snap = await transaction.get(ref);
    const atual = snap.get('agendamentoPublicacao') as AgendamentoPublicacao | null | undefined;
    if (!atual || atual.erro || new Date(atual.para) > now || snap.get('deletedAt')) return null;
    if (
      atual.iniciadoEm &&
      now.getTime() - new Date(atual.iniciadoEm).getTime() < EXECUCAO_EXPIRA_MS
    ) {
      return null;
    }
    transaction.update(ref, { 'agendamentoPublicacao.iniciadoEm': now.toISOString() });
    return atual;
  });
}

/** Só o necessário para cumprir o que a pessoa já tinha permissão de publicar ao agendar. */
const PERMISSOES_DO_AGENDAMENTO: AuthContext['permissions'] = [
  'event:read',
  'event:update',
  'news:read',
  'news:update',
  'news:publish',
  'announcement:read',
  'announcement:create',
  'announcement:publish',
  'archiveItem:create',
  'archiveItem:update',
  'archiveItem:publish',
  'archiveMedia:create',
  'mediaAsset:create',
];

/**
 * Publica os acontecimentos cuja hora marcada chegou e diz quando vence o
 * próximo. Nunca lança: quem chama pode ser a tela de quem só veio ler.
 */
export async function publicarAcontecimentosVencidos(
  container: ServerContainer,
  tenantId: string,
  now: Date = new Date(),
): Promise<{ publicados: number; proximo: string | null }> {
  try {
    const agendados = (await container.repositories.event.listScheduled(tenantId)).filter(
      (event) => event.agendamentoPublicacao && !event.agendamentoPublicacao.erro,
    );
    const proximo =
      agendados
        .map((event) => event.agendamentoPublicacao!.para)
        .filter((para) => new Date(para) > now)
        .sort()[0] ?? null;
    let publicados = 0;
    for (const event of agendados) {
      if (new Date(event.agendamentoPublicacao!.para) > now) continue;
      const agendamento = await reservar(container, event.id, now);
      if (!agendamento) continue;
      const ctx: AuthContext = {
        uid: agendamento.porUid,
        tenantId,
        roleId: 'agendamento',
        permissions: PERMISSOES_DO_AGENDAMENTO,
      };
      const { erros } = await publicarAcontecimento(container, ctx, event, agendamento.destinos);
      if (erros.length > 0) {
        await gravarPublicacaoDoAcontecimento(container, ctx, event.id, {
          agendamentoPublicacao: { ...agendamento, iniciadoEm: null, erro: erros.join(' ') },
        });
      } else {
        publicados += 1;
      }
    }
    return { publicados, proximo };
  } catch (error) {
    logger.error('Falha ao verificar publicações agendadas', {
      route: 'publicarAcontecimentosVencidos',
      ...errorToLogContext(error),
    });
    return { publicados: 0, proximo: null };
  }
}

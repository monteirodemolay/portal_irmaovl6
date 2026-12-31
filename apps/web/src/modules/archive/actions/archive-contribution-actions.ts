'use server';

import { acontecimentoPublicado } from '@vl6/domain';
import { createHash, randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import * as Sentry from '@sentry/nextjs';
import {
  archiveContributionSchema,
  errorToLogContext,
  logger,
  type ArchiveContributionTypeKey,
} from '@vl6/shared';
import { createServerContainer, createMediaStorage } from '@vl6/infra';
import type { WixMediaDestino } from '@vl6/shared';
import { requireSession } from '@/lib/auth/require-session';
import { readPhotoMetadata } from '../lib/photo-metadata';
import { invalidarAcervoDoPortal } from '@/lib/public-site/invalidar-site-publico';

export interface ArchiveContributionActionState {
  error: string | null;
  ok: boolean;
}

const EMPTY_STATE: ArchiveContributionActionState = { error: null, ok: false };

// Faixa MIME por tipo de contribuição — mais permissiva que o cadastro
// administrativo de Arquivos (aceita foto de documento escaneado), já que
// aqui o conteúdo ainda vai passar por moderação antes de virar item
// formal do Acervo.
const ALLOWED_CONTRIBUTION_MIME_TYPES: Record<'documento' | 'fotografia', string[]> = {
  documento: [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png',
  ],
  fotografia: ['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm'],
};

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

const COMBINING_MARKS_PATTERN = new RegExp(
  `[${String.fromCodePoint(0x0300)}-${String.fromCodePoint(0x036f)}]`,
  'g',
);

function sanitizeFileName(name: string): string {
  const withoutAccents = name.normalize('NFKD').replace(COMBINING_MARKS_PATTERN, '');
  const safe = withoutAccents.replace(/[^a-zA-Z0-9._-]/g, '-');
  return safe.slice(-150) || 'arquivo';
}

function validateContributionUpload(file: File, tipo: ArchiveContributionTypeKey): string | null {
  if (tipo === 'memoria') return null;
  const allowed = ALLOWED_CONTRIBUTION_MIME_TYPES[tipo];
  if (!allowed.includes(file.type)) {
    return 'O arquivo enviado não corresponde ao tipo selecionado.';
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return 'Arquivo muito grande: o limite é 10 MB.';
  }
  return null;
}

const MAX_PHOTOS_PER_SUBMISSION = 20;

/**
 * Envio de contribuição do Irmão. Aceita o formulário clássico do Acervo
 * (um arquivo) e o envio de fotos de um evento (várias fotos do celular,
 * campo `arquivos`, com `eventId`): cada foto vira uma contribuição
 * pendente própria, para a Administração aprovar ou rejeitar foto a foto.
 * Metadados da foto (data de captura, dimensões, aparelho, localização)
 * são lidos aqui no servidor e ficam só para a curadoria.
 */
export async function submitArchiveContributionAction(
  _prevState: ArchiveContributionActionState,
  formData: FormData,
): Promise<ArchiveContributionActionState> {
  const session = await requireSession();

  const eventIdRaw = formData.get('eventId');
  const eventId = typeof eventIdRaw === 'string' && eventIdRaw ? eventIdRaw : null;

  let fields;
  try {
    fields = archiveContributionSchema.parse({
      titulo: formData.get('titulo') || (eventId ? 'Foto do evento' : null),
      descricao: formData.get('descricao') || (eventId ? 'Foto enviada por um Irmão.' : null),
      tipo: formData.get('tipo') || (eventId ? 'fotografia' : null),
    });
  } catch {
    return { ...EMPTY_STATE, error: 'Dados inválidos. Verifique os campos obrigatórios.' };
  }

  const files = [...formData.getAll('arquivos'), formData.get('arquivo')].filter(
    (entry): entry is File => entry instanceof File && entry.size > 0,
  );

  if (fields.tipo !== 'memoria' && files.length === 0) {
    return { ...EMPTY_STATE, error: 'Selecione ao menos uma foto para enviar.' };
  }
  if (files.length > MAX_PHOTOS_PER_SUBMISSION) {
    return {
      ...EMPTY_STATE,
      error: `Envie no máximo ${MAX_PHOTOS_PER_SUBMISSION} fotos de cada vez.`,
    };
  }
  for (const file of files) {
    const validationError = validateContributionUpload(file, fields.tipo);
    if (validationError) {
      return { ...EMPTY_STATE, error: validationError };
    }
  }

  const container = createServerContainer();
  let destino: WixMediaDestino | undefined;
  if (eventId) {
    const event = await container.repositories.event.findById(eventId);
    if (
      !event ||
      event.tenantId !== session.authContext.tenantId ||
      event.deletedAt ||
      !acontecimentoPublicado(event)
    ) {
      return { ...EMPTY_STATE, error: 'Evento não encontrado. Volte e tente pelo evento.' };
    }
    // Fotos do Irmão vão para a pasta do evento no Wix Media (ano > mês > evento).
    destino = { tipo: 'evento', data: event.dataInicio, titulo: event.titulo };
  }

  const storage = createMediaStorage();
  const uploadedPaths: string[] = [];
  const rollback = async () => {
    for (const path of uploadedPaths) {
      try {
        await storage.delete(path);
      } catch (error) {
        logger.error('Falha ao reverter upload órfão de contribuição', {
          route: 'submitArchiveContributionAction:rollback',
          uploadPath: path,
          ...errorToLogContext(error),
        });
      }
    }
  };

  // Sem arquivo (relato/memória): uma única contribuição, como antes.
  const submissions = files.length > 0 ? files : [null];
  for (const file of submissions) {
    let arquivoUrl: string | null = null;
    let tamanhoBytes: number | null = null;
    let arquivoPath: string | null = null;
    let arquivoSha256: string | null = null;
    let metadata = {
      largura: null as number | null,
      altura: null as number | null,
      capturadaEm: null as Date | null,
      latitude: null as number | null,
      longitude: null as number | null,
      dispositivo: null as string | null,
    };

    if (file) {
      const buffer = Buffer.from(await file.arrayBuffer());
      arquivoSha256 = createHash('sha256').update(buffer).digest('hex');
      metadata = readPhotoMetadata(buffer, file.type);
      arquivoPath = `tenants/${session.authContext.tenantId}/contributions/${randomUUID()}-${sanitizeFileName(file.name)}`;
      try {
        const upload = await storage.upload({
          path: arquivoPath,
          buffer,
          contentType: file.type || 'application/octet-stream',
          destino,
        });
        // Chave estável do arquivo (\`wix:<id>\` no Wix Media), gravada na contribuição.
        arquivoPath = upload.storageKey;
        arquivoUrl = upload.url;
        tamanhoBytes = upload.sizeBytes;
        uploadedPaths.push(arquivoPath);
      } catch (error) {
        logger.error('Falha ao enviar arquivo de contribuição para o storage', {
          route: 'submitArchiveContributionAction',
          ...errorToLogContext(error),
        });
        Sentry.captureException(error, { tags: { route: 'submitArchiveContributionAction' } });
        await rollback();
        return {
          ...EMPTY_STATE,
          error: 'Não foi possível enviar as fotos. Tente novamente em instantes.',
        };
      }
    }

    const result = await container.useCases.submitArchiveContribution.execute(session.authContext, {
      ...fields,
      arquivoUrl,
      tamanhoBytes,
      eventId,
      arquivoNome: file?.name ?? null,
      arquivoTipo: file?.type || null,
      arquivoPath,
      arquivoSha256,
      ...metadata,
    });
    if (!result.ok) {
      await rollback();
      const friendlyError =
        result.error.code === 'not_found'
          ? 'Seu usuário não está vinculado a um cadastro de Irmão. Fale com a Administração da Loja.'
          : result.error.message;
      return { ...EMPTY_STATE, error: friendlyError };
    }
    // Sem moderação (decisão de Luís, 19/12/2026): a contribuição do Irmão
    // vai direto para o Portal do Irmão. A aprovação é feita aqui, pelo
    // servidor, só para esta contribuição recém-enviada pelo próprio autor.
    // Fica no Portal, com o nível de acesso do evento; o Site público não
    // recebe contribuições.
    const autoAprovacao = await container.useCases.moderateArchiveContribution.execute(
      {
        ...session.authContext,
        permissions: [...session.authContext.permissions, 'archiveContribution:manage'],
      },
      result.value.id,
      true,
      null,
    );
    if (!autoAprovacao.ok) {
      logger.error('Falha ao publicar contribuição automaticamente', {
        route: 'submitArchiveContributionAction',
        contributionId: result.value.id,
      });
    }
  }

  invalidarAcervoDoPortal();
  revalidatePath('/acervo/contribuir');
  revalidatePath('/admin/novo/teste-irmao/contribuir');
  if (eventId) {
    revalidatePath(`/eventos/${eventId}/enviar-fotos`);
    revalidatePath('/admin/acervo/contribuicoes');
  }
  return { error: null, ok: true };
}

export async function moderateArchiveContributionAction(
  contributionId: string,
  aprovar: boolean,
  motivoRejeicao: string | null,
  eventId?: string | null,
): Promise<void> {
  const session = await requireSession();
  const container = createServerContainer();
  const result = await container.useCases.moderateArchiveContribution.execute(
    session.authContext,
    contributionId,
    aprovar,
    motivoRejeicao,
    eventId === undefined ? {} : { eventId },
  );
  if (!result.ok) throw new Error(result.error.message);

  invalidarAcervoDoPortal();
  revalidatePath('/admin/acervo/contribuicoes');
  const publishedEventId = result.value.eventId;
  if (publishedEventId) {
    revalidatePath(`/acervo/eventos/${publishedEventId}`);
    revalidatePath(`/eventos/${publishedEventId}/enviar-fotos`);
  }
}

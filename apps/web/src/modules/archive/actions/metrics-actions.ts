'use server';

import { ARCHIVE_ITEM_TYPE_LABELS } from '@vl6/shared';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';

const MOST_VIEWED_LIMIT = 5;

export interface MostViewedArchiveItemView {
  id: string;
  titulo: string;
  tipoLabel: string;
  contagemVisualizacoes: number;
}

/**
 * Os itens do Acervo VL6 com mais visualizações — seção "Mais visualizados"
 * do Painel administrativo (Fase C "Administração & métricas"). Reaproveita
 * `ListMostViewedArchiveItemsUseCase`, só traduzindo `tipo` pro rótulo em
 * português.
 */
export async function loadMostViewedArchiveItemsAction(): Promise<MostViewedArchiveItemView[]> {
  const session = await requireSession();
  const container = createServerContainer();

  const items = await container.useCases.listMostViewedArchiveItems.execute(
    session.authContext,
    MOST_VIEWED_LIMIT,
  );

  return items.map((item) => ({
    id: item.id,
    titulo: item.titulo,
    tipoLabel: ARCHIVE_ITEM_TYPE_LABELS[item.tipo],
    contagemVisualizacoes: item.contagemVisualizacoes ?? 0,
  }));
}

export interface StorageUsageByBoardTermView {
  boardTermId: string;
  boardTermNome: string;
  totalBytes: number;
  quantidadeArquivos: number;
}

/**
 * Uso de armazenamento por Gestão — Fase C "Administração & métricas".
 * Reaproveita `GetStorageUsageByBoardTermUseCase` sem transformação (já
 * retorna o formato pronto pra tela).
 */
export async function loadStorageUsageByBoardTermAction(): Promise<StorageUsageByBoardTermView[]> {
  const session = await requireSession();
  const container = createServerContainer();

  return container.useCases.getStorageUsageByBoardTerm.execute(session.authContext);
}

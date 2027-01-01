import 'server-only';
import type { PageResult } from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import {
  restoreArchiveItemFromTrashAction,
  restoreArchiveMediaFromTrashAction,
} from '@/modules/archive/actions/trash-actions';
import { restoreLibraryItemAction } from '@/modules/library/actions/library-actions';

export interface ItemDaLixeira {
  id: string;
  nome: string;
  detalhe: string;
  motivo: string | null;
  excluidoEm: Date | null;
  restaurar: () => Promise<{ error: string | null }>;
}

const POR_PAGINA = 100;
const MAXIMO_DE_PAGINAS = 10;

async function todas<T>(
  buscar: (pagina: { limit: number; cursor?: string }) => Promise<PageResult<T>>,
): Promise<T[]> {
  const itens: T[] = [];
  let cursor: string | undefined;
  for (let i = 0; i < MAXIMO_DE_PAGINAS; i++) {
    const pagina = await buscar({ limit: POR_PAGINA, cursor });
    itens.push(...pagina.items);
    if (!pagina.hasMore || !pagina.nextCursor) break;
    cursor = pagina.nextCursor;
  }
  return itens;
}

/** Fotos, vídeos e documentos da Memória. Quem chama confere `archiveItem:delete`. */
export async function excluidosDaMemoria(tenantId: string): Promise<ItemDaLixeira[]> {
  const { repositories } = createServerContainer();
  const [conjuntos, arquivos] = await Promise.all([
    todas((pagina) => repositories.archiveItem.findDeletedByTenant(tenantId, pagina)),
    todas((pagina) => repositories.archiveMedia.findDeletedByTenant(tenantId, pagina)),
  ]);
  const midias = await Promise.all(
    arquivos.map((arquivo) => repositories.mediaAsset.findById(arquivo.mediaAssetId)),
  );
  return [
    ...conjuntos.map((conjunto) => ({
      id: `conjunto-${conjunto.id}`,
      nome: conjunto.titulo,
      detalhe: 'Conjunto da Memória',
      motivo: null,
      excluidoEm: conjunto.deletedAt,
      restaurar: restoreArchiveItemFromTrashAction.bind(null, conjunto.id),
    })),
    ...arquivos.map((arquivo, i) => ({
      id: `arquivo-${arquivo.id}`,
      nome: midias[i]?.originalName ?? 'arquivo',
      detalhe: 'Arquivo avulso da Memória',
      motivo: null,
      excluidoEm: arquivo.deletedAt,
      restaurar: restoreArchiveMediaFromTrashAction.bind(null, arquivo.id),
    })),
  ];
}

/** Obras da Biblioteca. Quem chama confere `libraryItem:manage`. */
export async function excluidosDaBiblioteca(tenantId: string): Promise<ItemDaLixeira[]> {
  const obras =
    await createServerContainer().repositories.libraryItem.listDeletedByTenant(tenantId);
  return obras.map((obra) => ({
    id: `livro-${obra.id}`,
    nome: obra.titulo ?? 'Obra sem título',
    detalhe: `Livro, ${obra.autor ?? 'autoria não informada'}`,
    motivo: obra.motivoExclusao ?? null,
    excluidoEm: obra.deletedAt,
    restaurar: restoreLibraryItemAction.bind(null, obra.id),
  }));
}

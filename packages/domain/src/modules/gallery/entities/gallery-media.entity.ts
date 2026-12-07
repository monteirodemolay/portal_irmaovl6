import type { GalleryMediaKind, ImageAuthorizationKind } from '@vl6/shared';
import type { BaseEntity } from '../../../shared/base-entity';

export interface GalleryMedia extends BaseEntity {
  albumId: string;
  tipo: GalleryMediaKind;
  url: string;
  urlMiniatura: string | null;
  ordem: number;
  legenda?: string | null;
  /** Declaração de autorização de imagem (obrigatória nas fotos de entidades paramaçônicas). */
  imageAuthorization?: {
    kind: ImageAuthorizationKind;
    declaredBy: string;
    /** ISO 8601; texto para sobreviver ao Firestore sem conversão de data aninhada. */
    declaredAt: string;
    observacao: string | null;
  } | null;
  /** Rascunho, Publicado ou Encerrado; ausente em mídia comum da Galeria. */
  publicationState?: 'rascunho' | 'publicado' | 'encerrado';
  /** Só mídia publicada, autorizada e marcada aqui sai no conteúdo aberto do site da Loja. */
  publicarNoSite?: boolean;
}

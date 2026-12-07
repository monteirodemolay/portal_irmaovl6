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
  /**
   * Denúncias feitas por membros. Qualquer foto do Portal pode ser denunciada.
   * Datas em ISO 8601 (texto) para sobreviver ao Firestore sem conversão aninhada.
   */
  denuncias?: GalleryMediaReport[];
  /** Foto retirada de circulação enquanto há denúncia aberta. A Administração decide. */
  suspensaPorDenuncia?: boolean;
  /** Atalho indexável: há ao menos uma denúncia aberta. */
  denunciaAberta?: boolean;
}

export interface GalleryMediaReport {
  id: string;
  denunciante: string;
  /** ISO 8601. */
  em: string;
  motivo: string;
  situacao: 'aberta' | 'mantida' | 'removida';
  decididaPor?: string | null;
  /** ISO 8601. */
  decididaEm?: string | null;
}

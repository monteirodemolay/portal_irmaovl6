import type { BaseEntity } from '../../../shared/base-entity';

export interface GalleryAlbum extends BaseEntity {
  titulo: string;
  categoria: string;
  capaUrl: string | null;
  dataEvento: Date;
  /** Álbum de uma entidade paramaçônica; fora da Galeria geral, aparece só na página da entidade. */
  paramasonicEntityId?: string | null;
}

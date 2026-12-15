import type { ArchiveContributionStatus, ArchiveContributionTypeKey } from '@vl6/shared';
import type { BaseEntity } from '../../../shared/base-entity';

/**
 * Envio de um Irmão para o Acervo (Estágio 8, §11.6g) — fica em quarentena
 * até um Administrador aprovar ou rejeitar. Aprovar não cria
 * automaticamente um `FileAsset`/`GalleryMedia`; incorporar ao Acervo
 * formal continua uma ação manual do Administrador pelos fluxos já
 * existentes, mantendo a escrita nas coleções canônicas exclusivamente
 * administrativa.
 */
export interface ArchiveContribution extends BaseEntity {
  memberId: string;
  /**
   * Evento/sessão ao qual a foto se refere, quando o Irmão enviou a partir
   * de um evento específico ("Enviar fotos" na página do evento). A
   * Administração pode corrigir o vínculo na curadoria antes de aprovar.
   * Campo aditivo opcional — contribuições antigas do Acervo não têm.
   */
  eventId?: string | null;
  /** Nome original do arquivo enviado pelo celular. */
  arquivoNome?: string | null;
  /** Tipo do arquivo (ex.: image/jpeg) informado no envio. */
  arquivoTipo?: string | null;
  /** Chave do arquivo no storage — usada para publicar no álbum ao aprovar. */
  arquivoPath?: string | null;
  /** SHA-256 do binário, para registro e detecção de duplicidade. */
  arquivoSha256?: string | null;
  /** Dimensões da foto em pixels, quando foi possível ler do arquivo. */
  largura?: number | null;
  altura?: number | null;
  /**
   * Data/hora de captura lida dos metadados da foto (EXIF), quando houver.
   * Ajuda a curadoria a conferir se a foto combina com a data do evento.
   */
  capturadaEm?: Date | null;
  /**
   * Localização dos metadados da foto (EXIF GPS), quando houver.
   * SENSÍVEL: só a curadoria administrativa vê; nunca exibir para Irmãos.
   */
  latitude?: number | null;
  longitude?: number | null;
  /** Aparelho que tirou a foto (EXIF Make/Model), quando houver. */
  dispositivo?: string | null;
  /** `ArchiveMedia.id` criada no álbum do evento quando a foto foi aprovada e publicada. */
  archiveMediaId?: string | null;
  titulo: string;
  descricao: string;
  tipo: ArchiveContributionTypeKey;
  arquivoUrl: string | null;
  tamanhoBytes: number | null;
  moderacaoStatus: ArchiveContributionStatus;
  motivoRejeicao: string | null;
  moderadoPor: string | null;
  moderadoEm: Date | null;
}

import type { MemberDegree } from '@vl6/shared';
import type { BaseEntity } from '../../../shared/base-entity';

/**
 * Publicações dos Irmãos (aprovado por Luís em 21/12/2026): artigos,
 * peças de arquitetura, estudos, poemas e outras produções, em duas
 * estantes. Cada publicação escolhe quem vê: o site público (depois do
 * sim do Venerável Mestre ou da Administração), todos os Irmãos do
 * Portal ou só a partir de um grau.
 */
export const PUBLICATION_SHELVES = ['maconico', 'geral'] as const;
export type PublicationShelf = (typeof PUBLICATION_SHELVES)[number];

export const PUBLICATION_TYPES = [
  'artigo',
  'peca_arquitetura',
  'estudo',
  'discurso',
  'texto',
  'poema',
  'livro_capitulo',
  'video_audio',
  'outra',
] as const;
export type PublicationType = (typeof PUBLICATION_TYPES)[number];

export const PUBLICATION_FORMATS = ['texto', 'pdf', 'link'] as const;
export type PublicationFormat = (typeof PUBLICATION_FORMATS)[number];

export const PUBLICATION_AUDIENCES = ['site', 'irmaos', 'grau'] as const;
export type PublicationAudience = (typeof PUBLICATION_AUDIENCES)[number];

/** Situação padrão da Gestão: Rascunho, Publicado ou Encerrado (oculto). */
export const PUBLICATION_SITUATIONS = ['rascunho', 'publicado', 'encerrado'] as const;
export type PublicationSituation = (typeof PUBLICATION_SITUATIONS)[number];

/** Pedido de site: nenhum, aguardando o sim, aprovado ou devolvido ao autor. */
export const PUBLICATION_SITE_STATUSES = ['nenhum', 'aguardando', 'aprovado', 'devolvido'] as const;
export type PublicationSiteStatus = (typeof PUBLICATION_SITE_STATUSES)[number];

export interface PublicationSiteReview {
  status: PublicationSiteStatus;
  pedidoEm: Date | null;
  decididoEm: Date | null;
  /** uid de quem aprovou ou devolveu. */
  decididoPor: string | null;
  /** Motivo escrito ao devolver. */
  motivo: string | null;
  /** Assinatura do conteúdo aprovado: mudou, volta para a fila. */
  hashAprovado: string | null;
}

export interface MemberPublication extends BaseEntity {
  autorMemberId: string;
  coautoresMemberIds: string[];
  /** Coautores de fora da Loja, só pelo nome. */
  coautoresExternos: string[];
  estante: PublicationShelf;
  tipo: PublicationType;
  titulo: string;
  subtitulo: string | null;
  /** Endereço próprio, único na Loja: /publicacoes/<slug>. */
  slug: string;
  etiquetas: string[];
  formato: PublicationFormat;
  /**
   * Texto escrito no Portal, em marcação simples (## intertítulo, > citação,
   * - lista, **negrito**, *itálico*). Vira HTML só na exibição, sempre a
   * partir do texto escapado, então nenhum HTML do autor chega à página.
   */
  texto: string | null;
  /** PDF no Wix Media (pasta restrita), servido só pela rota do Portal. */
  arquivoUrl: string | null;
  arquivoNome: string | null;
  linkExterno: string | null;
  isbnDoi: string | null;
  capaUrl: string | null;
  /** Sessão ou evento da Agenda em que foi apresentada. */
  eventId: string | null;
  visibilidade: PublicationAudience;
  grauMinimo: MemberDegree | null;
  /** O autor declarou que o texto maçônico não traz conteúdo ritualístico reservado. */
  semConteudoReservado: boolean;
  situacao: PublicationSituation;
  publicadoEm: Date | null;
  site: PublicationSiteReview;
  /** Quem lançou: o próprio autor ou a Gestão em nome dele. */
  lancadoPor: 'autor' | 'gestao';
}

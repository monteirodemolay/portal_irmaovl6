import type { BaseEntity } from '../../../shared/base-entity';

/**
 * Categoria própria da Palavra do Venerável. Ela usa a mesma coleção de
 * conteúdo das notícias, mas é uma editoria separada: nenhuma tela mistura
 * as duas, e só o Venerável Mestre da Gestão vigente (ou a Administração)
 * publica nela, pelo acesso próprio da Palavra.
 */
export const PALAVRA_DO_VENERAVEL_CATEGORIA = 'Palavra do Venerável';

export interface News extends BaseEntity {
  titulo: string;
  subtitulo: string | null;
  slug: string;
  imagemCapaUrl: string | null;
  conteudoHtml: string;
  autorId: string;
  categoria: string;
  destaque?: boolean;
  destaquePrincipal?: boolean;
  /**
   * Evento/Sessão que originou historicamente a matéria. A data editorial
   * permanece em dataPublicacao; a data histórica vem de Event.dataInicio.
   * Opcional para compatibilidade com notícias legadas.
   */
  eventId?: string | null;
  /**
   * Biografia em que a matéria entra (31/12/2026): `gestao` é marco da
   * Gestão da época; outro valor é o endereço da página do Irmão. Vazio, a
   * matéria fica só em Notícias.
   */
  biografiaDe?: string | null;
  /**
   * Links de publicações externas no Instagram relacionadas a esta matéria.
   * O vínculo é editorial: quando a notícia está ligada a um Evento, esses
   * links também aparecem automaticamente na memória daquele acontecimento.
   * Campo aditivo/opcional para compatibilidade com notícias legadas.
   */
  instagramUrls?: string[];
  /**
   * Versão da reconciliação automática Notícias → Evento → Acervo. Ausente/0
   * indica registro legado ainda não conferido pelo reconciliador. O número
   * permite evoluir a rotina no futuro e refazer o backfill sem criar outro
   * campo ou perder idempotência.
   */
  archiveSyncVersion?: number;
  /**
   * Legado: Notícias e Palavra do Venerável publicadas vão sempre para o
   * Portal público (vl6.com.br/Wix), sem depender deste campo.
   * Ver docs/architecture/25-sincronizacao-noticias-wix.md.
   */
  publicarPortalPublico?: boolean;
  /**
   * Notícia só para os Irmãos: publicada no Portal, não vai ao Site da Loja.
   * Escolha feita em "Onde sai"; ausente (padrão) sai nos dois lugares.
   */
  foraDoSite?: boolean;
  /** Texto só para o público; vazio usa o texto da notícia (a tela avisa). */
  conteudoPublicoHtml?: string | null;
  /** Mapa Portal ↔ Wix (idempotência e anti-laço da importação inversa). */
  wixPostId?: string | null;
  wixPostUrl?: string | null;
  wixSyncStatus?:
    'nao_sincronizado' | 'aguardando_configuracao' | 'publicado' | 'despublicado' | 'erro' | null;
  wixSyncError?: string | null;
  wixContentHash?: string | null;
  wixSyncedAt?: Date | null;
  /**
   * Agendamento de publicação (Palavra do Venerável): data/hora futura em
   * que ela entra no ar sozinha, no Portal e no Wix. Enquanto aguarda,
   * `publicado` é false e `status` é 'draft'; ao vencer, a rotina de
   * publicação agendada publica e limpa este campo. Null nos demais casos.
   */
  publicarEm?: Date | null;
  /**
   * Member.id de quem assina a Palavra, sempre um integrante da Gestão
   * vigente (o Venerável Mestre ou o substituto escolhido na tela de
   * publicação). A assinatura é montada no servidor a partir deste
   * vínculo, nunca digitada à mão.
   */
  palavraAssinanteMemberId?: string | null;
  publicado: boolean;
  dataPublicacao: Date | null;
  contagemVisualizacoes: number;
}

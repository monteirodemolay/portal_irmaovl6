import { MEMBER_DEGREES, type MemberDegree } from '@vl6/shared';
import { ok, err, ValidationError, type Result } from '../../../shared/result';
import {
  PUBLICATION_AUDIENCES,
  PUBLICATION_FORMATS,
  PUBLICATION_SHELVES,
  PUBLICATION_TYPES,
  type MemberPublication,
  type PublicationAudience,
  type PublicationFormat,
  type PublicationShelf,
  type PublicationType,
} from '../entities/member-publication.entity';

export const PUBLICATION_SHELF_LABELS: Record<PublicationShelf, string> = {
  maconico: 'Conhecimento maçônico',
  geral: 'Conhecimento geral',
};

export const PUBLICATION_TYPE_LABELS: Record<PublicationType, string> = {
  artigo: 'Artigo',
  peca_arquitetura: 'Peça de arquitetura',
  estudo: 'Estudo',
  discurso: 'Discurso ou palestra',
  texto: 'Texto ou crônica',
  poema: 'Poema',
  livro_capitulo: 'Livro ou capítulo publicado fora',
  video_audio: 'Vídeo ou áudio',
  outra: 'Outra produção',
};

export const PUBLICATION_AUDIENCE_LABELS: Record<PublicationAudience, string> = {
  site: 'Site público',
  irmaos: 'Todos os Irmãos',
  grau: 'A partir de um grau',
};

const DEGREE_ORDER: Record<MemberDegree, number> = { aprendiz: 1, companheiro: 2, mestre: 3 };

export const PUBLICATION_LIMITS = {
  titulo: 160,
  subtitulo: 240,
  texto: 60000,
  etiquetas: 10,
  etiqueta: 40,
  coautores: 10,
  coautorExterno: 120,
  url: 600,
  isbnDoi: 80,
  motivo: 600,
} as const;

/** Rótulo do público, com o grau quando for o caso. */
export function publicationAudienceLabel(
  pub: Pick<MemberPublication, 'visibilidade' | 'grauMinimo'>,
): string {
  if (pub.visibilidade === 'grau' && pub.grauMinimo) {
    const nomes: Record<MemberDegree, string> = {
      aprendiz: 'A partir do Aprendiz',
      companheiro: 'A partir do Companheiro',
      mestre: 'Só Mestres',
    };
    return nomes[pub.grauMinimo];
  }
  return PUBLICATION_AUDIENCE_LABELS[pub.visibilidade];
}

export function publicationSlug(titulo: string): string {
  return (
    titulo
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80) || 'publicacao'
  );
}

export interface PublicationViewer {
  memberId: string | null;
  grau: MemberDegree | null;
  /** Moderação (Secretaria e Administração) vê tudo, inclusive rascunho e encerrado. */
  podeModerar: boolean;
}

export function isPublicationAuthor(
  pub: Pick<MemberPublication, 'autorMemberId' | 'coautoresMemberIds'>,
  memberId: string | null,
): boolean {
  return Boolean(
    memberId && (pub.autorMemberId === memberId || pub.coautoresMemberIds.includes(memberId)),
  );
}

/** Quem vê a publicação no Portal. O grau é sempre o do cadastro, lido no servidor. */
export function canViewPublicationInPortal(
  pub: MemberPublication,
  viewer: PublicationViewer,
): boolean {
  if (pub.deletedAt) return false;
  if (viewer.podeModerar || isPublicationAuthor(pub, viewer.memberId)) return true;
  if (pub.situacao !== 'publicado') return false;
  if (pub.visibilidade !== 'grau') return Boolean(viewer.memberId);
  if (!viewer.grau || !pub.grauMinimo) return false;
  return DEGREE_ORDER[viewer.grau] >= DEGREE_ORDER[pub.grauMinimo];
}

/** Só o que foi marcado Site público, aprovado e publicado aparece no site. */
export function isPublicationOnPublicSite(pub: MemberPublication): boolean {
  return (
    !pub.deletedAt &&
    pub.situacao === 'publicado' &&
    pub.visibilidade === 'site' &&
    pub.site.status === 'aprovado' &&
    (pub.estante === 'geral' || pub.semConteudoReservado)
  );
}

/** Assinatura do conteúdo que o site mostra: mudou, precisa de novo sim. */
export function publicationContentHash(
  pub: Pick<
    MemberPublication,
    | 'estante'
    | 'tipo'
    | 'titulo'
    | 'subtitulo'
    | 'texto'
    | 'arquivoUrl'
    | 'linkExterno'
    | 'capaUrl'
    | 'coautoresMemberIds'
    | 'coautoresExternos'
  >,
): string {
  const base = JSON.stringify([
    pub.estante,
    pub.tipo,
    pub.titulo,
    pub.subtitulo,
    pub.texto,
    pub.arquivoUrl,
    pub.linkExterno,
    pub.capaUrl,
    pub.coautoresMemberIds,
    pub.coautoresExternos,
  ]);
  // FNV-1a de 32 bits: só para comparar versões, não é segurança.
  let hash = 0x811c9dc5;
  for (let i = 0; i < base.length; i++) {
    hash ^= base.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

export interface MemberPublicationInput {
  estante: string;
  tipo: string;
  titulo: string;
  subtitulo?: string | null;
  etiquetas?: string | string[] | null;
  formato: string;
  texto?: string | null;
  arquivoUrl?: string | null;
  arquivoNome?: string | null;
  linkExterno?: string | null;
  isbnDoi?: string | null;
  capaUrl?: string | null;
  eventId?: string | null;
  coautoresMemberIds?: string[] | null;
  coautoresExternos?: string | string[] | null;
  visibilidade: string;
  grauMinimo?: string | null;
  semConteudoReservado?: boolean;
}

export type CleanPublicationInput = Pick<
  MemberPublication,
  | 'estante'
  | 'tipo'
  | 'titulo'
  | 'subtitulo'
  | 'etiquetas'
  | 'formato'
  | 'texto'
  | 'arquivoUrl'
  | 'arquivoNome'
  | 'linkExterno'
  | 'isbnDoi'
  | 'capaUrl'
  | 'eventId'
  | 'coautoresMemberIds'
  | 'coautoresExternos'
  | 'visibilidade'
  | 'grauMinimo'
  | 'semConteudoReservado'
>;

function texto(value: string | null | undefined, max: number): string | null {
  const limpo = (value ?? '').replace(/\r\n/g, '\n').trim();
  return limpo ? limpo.slice(0, max) : null;
}

function lista(value: string | string[] | null | undefined, maxItens: number, maxTam: number) {
  const itens = Array.isArray(value) ? value : (value ?? '').split(/[,;\n]/);
  const vistos = new Set<string>();
  const saida: string[] = [];
  for (const bruto of itens) {
    const item = bruto.replace(/\s+/g, ' ').trim().slice(0, maxTam);
    const chave = item.toLowerCase();
    if (!item || vistos.has(chave)) continue;
    vistos.add(chave);
    saida.push(item);
    if (saida.length >= maxItens) break;
  }
  return saida;
}

function urlSegura(value: string | null | undefined): string | null | 'invalida' {
  const limpo = texto(value, PUBLICATION_LIMITS.url);
  if (!limpo) return null;
  try {
    const url = new URL(limpo);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : 'invalida';
  } catch {
    return 'invalida';
  }
}

function umDe<T extends string>(value: string, opcoes: readonly T[]): T | null {
  return (opcoes as readonly string[]).includes(value) ? (value as T) : null;
}

/** Limpa e confere o formulário. Erros em português, prontos para a tela. */
export function cleanPublicationInput(input: MemberPublicationInput): Result<CleanPublicationInput> {
  const estante = umDe(input.estante, PUBLICATION_SHELVES);
  const tipo = umDe(input.tipo, PUBLICATION_TYPES);
  const formato = umDe(input.formato, PUBLICATION_FORMATS) as PublicationFormat | null;
  const visibilidade = umDe(input.visibilidade, PUBLICATION_AUDIENCES);
  if (!estante) return err(new ValidationError('Escolha a estante.'));
  if (!tipo) return err(new ValidationError('Escolha o tipo.'));
  if (!formato) return err(new ValidationError('Escolha o formato.'));
  if (!visibilidade) return err(new ValidationError('Escolha quem vê.'));

  const titulo = texto(input.titulo, PUBLICATION_LIMITS.titulo);
  if (!titulo) return err(new ValidationError('Escreva o título.'));

  const corpo = texto(input.texto, PUBLICATION_LIMITS.texto);
  const arquivoUrl = urlSegura(input.arquivoUrl);
  const linkExterno = urlSegura(input.linkExterno);
  const capaUrl = urlSegura(input.capaUrl);
  if (arquivoUrl === 'invalida') return err(new ValidationError('O arquivo enviado não é válido.'));
  if (linkExterno === 'invalida') {
    return err(new ValidationError('O link precisa começar com https:// ou http://.'));
  }
  if (capaUrl === 'invalida') return err(new ValidationError('A capa enviada não é válida.'));
  if (formato === 'texto' && !corpo) return err(new ValidationError('Escreva o texto.'));
  if (formato === 'pdf' && !arquivoUrl) return err(new ValidationError('Envie o PDF.'));
  if (formato === 'link' && !linkExterno) return err(new ValidationError('Informe o link.'));

  let grauMinimo: MemberDegree | null = null;
  if (visibilidade === 'grau') {
    grauMinimo = umDe(input.grauMinimo ?? '', MEMBER_DEGREES);
    if (!grauMinimo) return err(new ValidationError('Escolha o grau mínimo.'));
  }
  const semConteudoReservado = Boolean(input.semConteudoReservado);
  if (estante === 'maconico' && visibilidade === 'site' && !semConteudoReservado) {
    return err(
      new ValidationError(
        'Para pedir o site, confirme que o texto não traz conteúdo ritualístico reservado.',
      ),
    );
  }

  return ok({
    estante,
    tipo,
    titulo,
    subtitulo: texto(input.subtitulo, PUBLICATION_LIMITS.subtitulo),
    etiquetas: lista(input.etiquetas, PUBLICATION_LIMITS.etiquetas, PUBLICATION_LIMITS.etiqueta),
    formato,
    // Guarda só o que o formato usa, para o site nunca mostrar um resto.
    texto: formato === 'texto' ? corpo : null,
    arquivoUrl: formato === 'pdf' ? arquivoUrl : null,
    arquivoNome: formato === 'pdf' ? texto(input.arquivoNome, 160) : null,
    linkExterno: formato === 'link' ? linkExterno : null,
    isbnDoi: formato === 'link' ? texto(input.isbnDoi, PUBLICATION_LIMITS.isbnDoi) : null,
    capaUrl,
    eventId: texto(input.eventId, 120),
    coautoresMemberIds: lista(input.coautoresMemberIds ?? [], PUBLICATION_LIMITS.coautores, 120),
    coautoresExternos: lista(
      input.coautoresExternos,
      PUBLICATION_LIMITS.coautores,
      PUBLICATION_LIMITS.coautorExterno,
    ),
    visibilidade,
    grauMinimo,
    semConteudoReservado: estante === 'maconico' ? semConteudoReservado : false,
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function inline(value: string): string {
  return escapeHtml(value)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<em>$2</em>');
}

/**
 * Marcação simples do texto do Irmão para HTML. Tudo é escapado antes, e
 * só estas tags saem: h2, p, br, blockquote, ul, li, strong, em.
 */
export function renderPublicationText(markup: string | null): string {
  if (!markup) return '';
  const blocos = markup.replace(/\r\n/g, '\n').split(/\n\s*\n/);
  const html: string[] = [];
  for (const bloco of blocos) {
    const linhas = bloco.split('\n').map((l) => l.trimEnd());
    if (linhas.every((l) => !l.trim())) continue;
    if (linhas.length === 1 && /^#{2,3}\s+/.test(linhas[0]!)) {
      html.push(`<h2>${inline(linhas[0]!.replace(/^#{2,3}\s+/, ''))}</h2>`);
      continue;
    }
    if (linhas.every((l) => /^\s*[-•]\s+/.test(l))) {
      const itens = linhas.map((l) => `<li>${inline(l.replace(/^\s*[-•]\s+/, ''))}</li>`);
      html.push(`<ul>${itens.join('')}</ul>`);
      continue;
    }
    if (linhas.every((l) => /^\s*>\s?/.test(l))) {
      const corpo = linhas.map((l) => inline(l.replace(/^\s*>\s?/, ''))).join('<br>');
      html.push(`<blockquote><p>${corpo}</p></blockquote>`);
      continue;
    }
    html.push(`<p>${linhas.map(inline).join('<br>')}</p>`);
  }
  return html.join('\n');
}

/** Resumo em texto corrido para cartões e para o compartilhamento. */
export function publicationExcerpt(pub: Pick<MemberPublication, 'subtitulo' | 'texto'>): string {
  if (pub.subtitulo) return pub.subtitulo;
  const corrido = (pub.texto ?? '')
    .replace(/^#{2,3}\s+/gm, '')
    .replace(/^\s*[>\-•]\s?/gm, '')
    .replace(/\*+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return corrido.length > 220 ? `${corrido.slice(0, 217).trimEnd()}…` : corrido;
}

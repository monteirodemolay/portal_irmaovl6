import type { FotoAjuste } from './foto-em-tamanho-de-tela';
import { fimDoPeriodo } from '@vl6/domain';
import { negritoPorAsteriscos } from '@/modules/content/lib/palavra-negrito';
/**
 * Página pública servida pelo Portal do Irmão (docs/architecture/26).
 *
 * Fontes privadas que alimentam o público, sempre por lista branca:
 * - News publicada em Notícias / Notícias VL6 / Palavra do Venerável
 *   (as duas editorias são sempre públicas, nos dois lugares);
 * - Event futuro com `nivelAcesso === 'publico'` e que não é Sessão;
 * - ArchiveMedia foto com `accessLevel === 'publico'` e
 *   `publicacaoStatus === 'publicado'`;
 * - Gestão vigente e anteriores (BoardTerm + cargos + nome público).
 *
 * Nada de Irmãos, cartas, conhecimento restrito, administração, avisos
 * internos ou acervo não aprovado atravessa este módulo: cada seletor
 * monta um objeto novo só com os campos nomeados aqui.
 */

export type PublicAssunto =
  'Sessões' | 'Eventos' | 'Ação social' | 'Juventude' | 'Estudos' | 'Patrimônio' | 'Notícias';

export interface PublicEditorialItem {
  titulo: string;
  subtitulo: string | null;
  slug: string;
  categoria: 'Notícias' | 'Palavra do Venerável';
  assunto: PublicAssunto;
  imagemCapaUrl: string | null;
  videoUrl: string | null;
  dataPublicacao: string | null;
  excerpt: string;
  href: string;
  legacyWixUrl: string;
}

interface EditorialSource {
  titulo: string;
  subtitulo: string | null;
  slug: string;
  imagemCapaUrl: string | null;
  conteudoHtml: string;
  conteudoPublicoHtml?: string | null;
  categoria: string;
  publicado: boolean;
  dataPublicacao: Date | null;
  foraDoSite?: boolean;
  deletedAt?: Date | null;
  wixPostUrl?: string | null;
}

function normalizeLabel(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

export function publicEditorialCategory(
  item: Pick<EditorialSource, 'categoria' | 'titulo' | 'slug'>,
): 'Notícias' | 'Palavra do Venerável' | null {
  const categoria = normalizeLabel(item.categoria);
  if (
    categoria === 'palavra do veneravel' ||
    normalizeLabel(item.titulo).startsWith('palavra do veneravel') ||
    normalizeLabel(item.slug).startsWith('palavra-do-veneravel')
  ) {
    return 'Palavra do Venerável';
  }
  // "Notícias VL6" é a categoria das matérias importadas do blog público.
  if (categoria === 'noticias' || categoria === 'noticias vl6') return 'Notícias';
  return null;
}

export function stripHtml(value: string): string {
  return value
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface PublicPalavraPresentation {
  tema: string | null;
  subtitulo: string | null;
  corpoHtml: string;
  /** Assinatura como estava guardada no texto, só como reserva. */
  assinaturaGuardada: { veneravelNome: string; gestaoNome: string | null } | null;
}

interface HtmlParagraph {
  html: string;
  inner: string;
  texto: string;
  index: number;
}

function htmlParagraphs(html: string): HtmlParagraph[] {
  return Array.from(html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)).map((match) => ({
    html: match[0],
    inner: match[1] ?? '',
    texto: stripHtml(match[1] ?? ''),
    index: match.index ?? 0,
  }));
}

function onlyWrapped(inner: string, tag: 'strong' | 'em'): boolean {
  const semSpans = inner.replace(/<\/?span\b[^>]*>/gi, '').trim();
  return new RegExp(`^<${tag}\\b[^>]*>[\\s\\S]*</${tag}>$`, 'i').test(semSpans);
}

function removeParagraph(html: string, paragraph: HtmlParagraph): string {
  return html.slice(0, paragraph.index) + html.slice(paragraph.index + paragraph.html.length);
}

/**
 * Apresentação única da Palavra (crítica de Luís, 16/12/2026): o tema e
 * o subtítulo que abrem o texto guardado sobem para o cabeçalho uma só
 * vez e saem do corpo, que começa na saudação. Sem resumo colado no
 * topo, sem "Por Redação", sem galeria/fonte repetindo a capa e com a
 * assinatura marcada uma vez ao final. Vale na página e no pop-up, para
 * qualquer Venerável/Gestão, sem alterar o conteúdo guardado.
 */
export function palavraPresentation(htmlInput: string): PublicPalavraPresentation {
  let html = sanitizePublicHtml(htmlInput)
    .replace(/<div\b[^>]*data-news-gallery[^>]*>[\s\S]*?<\/div>/gi, '')
    // *texto* e **texto** viram negrito também nas Palavras já publicadas
    // (Luís, 21/12/2026); só no texto, nunca dentro das tags.
    .replace(/>([^<]+)</g, (_, texto: string) => `>${negritoPorAsteriscos(texto)}<`)
    .trim();

  // "Fonte original: <url>" é registro de importação, não leitura.
  for (const paragraph of htmlParagraphs(html).reverse()) {
    if (/^fonte original:/i.test(paragraph.texto)) html = removeParagraph(html, paragraph);
  }

  let tema: string | null = null;
  let subtitulo: string | null = null;
  const significativos = () => htmlParagraphs(html).filter((paragraph) => paragraph.texto);
  const primeiro = significativos()[0];
  if (primeiro && onlyWrapped(primeiro.inner, 'strong') && primeiro.texto.length <= 160) {
    tema = primeiro.texto;
    html = removeParagraph(html, primeiro);
    const segundo = significativos()[0];
    if (segundo && onlyWrapped(segundo.inner, 'em') && segundo.texto.length <= 240) {
      subtitulo = segundo.texto;
      html = removeParagraph(html, segundo);
    }
  }

  // Assinatura não mora no texto: quem assina é o cadastro da Gestão
  // (Venerável e nome da Gestão, sem logo embaixo — Luís, 16/12/2026).
  // As linhas guardadas no fim do texto saem do corpo e ficam só como
  // reserva, caso o cadastro não resolva.
  const paragraphs = significativos();
  const assinaturaIndex = paragraphs.findIndex(
    (paragraph, index) =>
      index >= paragraphs.length - 6 &&
      onlyWrapped(paragraph.inner, 'strong') &&
      /^vener[aá]vel mestre$/i.test(paragraphs[index + 1]?.texto ?? ''),
  );
  let assinaturaGuardada: PublicPalavraPresentation['assinaturaGuardada'] = null;
  if (assinaturaIndex >= 0) {
    const linhas = paragraphs.slice(assinaturaIndex, assinaturaIndex + 5);
    assinaturaGuardada = {
      veneravelNome: linhas[0]!.texto,
      gestaoNome: linhas.find((linha) => /^gest[aã]o\b/i.test(linha.texto))?.texto ?? null,
    };
    for (const paragraph of [...linhas].reverse()) html = removeParagraph(html, paragraph);
  }

  // Assinatura e lema colados no corpo, num parágrafo só com quebras de
  // linha (Palavra de 21/12/2026): o cadastro já assina embaixo.
  for (const paragraph of significativos().slice(-4).reverse()) {
    const lema = /^[“"*]*fortalecendo la[cç]os,? construindo o futuro\.?[”"*]*$/i.test(
      paragraph.texto,
    );
    const assinatura =
      /<br\s*\/?>/i.test(paragraph.inner) &&
      /vener[aá]vel mestre/i.test(paragraph.texto) &&
      /verdadeira luz/i.test(paragraph.texto) &&
      paragraph.texto.length <= 260;
    if (!lema && !assinatura) break;
    if (assinatura && !assinaturaGuardada) {
      const nome = /^<strong\b[^>]*>([\s\S]*?)<\/strong>/i.exec(paragraph.inner.trim())?.[1];
      if (nome) {
        assinaturaGuardada = {
          veneravelNome: stripHtml(nome),
          gestaoNome: /gest[aã]o\s+(\d{4}\/\d{4})/i.exec(paragraph.texto)?.[0] ?? null,
        };
      }
    }
    html = removeParagraph(html, paragraph);
  }

  // Saudação em dobro: a do modelo e a que o autor escreveu logo abaixo.
  const [primeiraSaudacao, segundaSaudacao] = significativos();
  if (
    primeiraSaudacao &&
    segundaSaudacao &&
    /^meus queridos irm[aã]os,?$/i.test(primeiraSaudacao.texto) &&
    /^meus (queridos|estimados|caros)\b/i.test(segundaSaudacao.texto) &&
    segundaSaudacao.texto.length <= 80
  ) {
    html = removeParagraph(html, primeiraSaudacao);
  }

  return { tema, subtitulo, corpoHtml: html.trim(), assinaturaGuardada };
}

/**
 * Título da Palavra no padrão do português (Luís, 16/12/2026): primeira
 * letra maiúscula, maiúscula só em nome próprio e regra do português,
 * sem tudo em maiúsculas nem mistura estranha, e sem a data que vinha
 * colocada no título ("Palavra do Venerável - 03/08/2026"). Só muda a
 * apresentação pública; o título guardado continua como está.
 */
const PALAVRA_NOMES_PROPRIOS = new Map([
  ['irmão', 'Irmão'],
  ['irmãos', 'Irmãos'],
  ['pai', 'Pai'],
  ['deus', 'Deus'],
  ['loja', 'Loja'],
  ['maçonaria', 'Maçonaria'],
  ['maçônica', 'Maçônica'],
  ['venerável', 'Venerável'],
  ['gestão', 'Gestão'],
  ['oriente', 'Oriente'],
  ['independência', 'Independência'],
  ['brasil', 'Brasil'],
  ['verdadeira', 'Verdadeira'],
  ['luz', 'Luz'],
  ['rio', 'Rio'],
  ['verde', 'Verde'],
  ['abnt', 'ABNT'],
  ['vl6', 'VL6'],
  ['gleg', 'GLEG'],
]);

export function palavraTituloPadrao(titulo: string): string {
  const semData = titulo
    .trim()
    .replace(/\s*[-–—]\s*\d{1,2}\/\d{1,2}\/\d{2,4}\s*$/, '')
    .replace(/\s+\d{1,2}\/\d{1,2}\/\d{2,4}\s*$/, '')
    .trim();
  let capitalizarProxima = true;
  return semData
    .toLocaleLowerCase('pt-BR')
    .split(/(\s+)/)
    .map((parte) => {
      if (!parte.trim()) return parte;
      const nucleo = parte.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
      const proprio = PALAVRA_NOMES_PROPRIOS.get(nucleo);
      let palavra = proprio ? parte.replace(nucleo, proprio) : parte;
      if (capitalizarProxima) {
        palavra = palavra.replace(/\p{L}/u, (letra) => letra.toLocaleUpperCase('pt-BR'));
      }
      capitalizarProxima = /[.!?:]$/.test(parte);
      return palavra;
    })
    .join('');
}

function httpsUrlOrNull(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

/**
 * Assunto da matéria para os filtros de Notícias, aprovado por Luís em
 * 16/12/2026. Não há campo de assunto no cadastro, então a classificação
 * sai só das palavras do título e do resumo já públicos, sem inventar
 * dado novo; o que não se encaixa fica em Notícias.
 */
export function publicAssunto(titulo: string, excerpt: string): PublicAssunto {
  const texto = normalizeLabel(`${titulo} ${excerpt}`);
  if (/demolay|filhas de jo|bethel|juventude|capitulo/.test(texto)) return 'Juventude';
  if (/acao social|benefic|doacao|arrecad|corrente do bem|abas|solidari/.test(texto)) {
    return 'Ação social';
  }
  if (/templo|placa|patrimonio|fachada|reforma|obra/.test(texto)) return 'Patrimônio';
  if (/palestra|estudo|alquimia|conhecimento|simposio|curso/.test(texto)) return 'Estudos';
  if (/sessao|filiacao|transferencia|iniciacao|elevacao|exaltacao|instalacao|posse/.test(texto)) {
    return 'Sessões';
  }
  if (/confraternizacao|almoco|pizza|festa|aniversario|evento|encontro|celebra/.test(texto)) {
    return 'Eventos';
  }
  return 'Notícias';
}

/**
 * Vídeo público da matéria (Reels do Instagram ou YouTube), só quando o
 * endereço já está no texto publicado. Sem fonte, nenhum vídeo é
 * inventado e a página mostra só o texto.
 */
export function publicVideoUrl(html: string): string | null {
  const match = html.match(
    /https:\/\/(?:www\.)?(?:instagram\.com\/(?:reel|reels|p)\/[A-Za-z0-9_-]+|youtube\.com\/watch\?v=[A-Za-z0-9_-]+|youtu\.be\/[A-Za-z0-9_-]+)/i,
  );
  return match ? match[0] : null;
}

/**
 * Foto oficial pública: só URL https do CDN do Wix
 * (static.wixstatic.com), caminho seguro do doc 27. Foto em outro
 * endereço, pasta restrita ou arquivo interno nunca sai no público.
 */
export function publicWixPhotoUrl(value: string | null | undefined): string | null {
  const url = httpsUrlOrNull(value);
  if (!url) return null;
  try {
    return new URL(url).hostname === 'static.wixstatic.com' ? url : null;
  } catch {
    return null;
  }
}

/**
 * Foto do perfil do Irmão para a diretoria pública. Cada Irmão tem seu
 * cadastro e a foto dele acompanha o cargo em qualquer Gestão, sem
 * depender de a imagem estar no Media Wix. Só endereço https entra.
 */
export function publicProfilePhotoUrl(value: string | null | undefined): string | null {
  return httpsUrlOrNull(value);
}

export type { FotoAjuste };

export function toPublicEditorialItem(item: EditorialSource): PublicEditorialItem | null {
  if (item.foraDoSite) return null;
  if (!item.publicado || item.deletedAt || !item.titulo.trim() || !item.slug.trim()) return null;
  const categoria = publicEditorialCategory(item);
  if (!categoria) return null;
  const rawHtml = item.conteudoPublicoHtml?.trim() || item.conteudoHtml;
  const apresentacao = categoria === 'Palavra do Venerável' ? palavraPresentation(rawHtml) : null;
  // Subtítulo guardado longo é o começo do texto colado (importação do
  // Wix): não sobe para o cabeçalho nem vira resumo. O resumo nasce dos
  // parágrafos reais, com espaços, pulando tema, subtítulo e saudação.
  const subtituloGuardado = item.subtitulo?.trim();
  const subtitulo =
    apresentacao?.subtitulo ??
    (subtituloGuardado && subtituloGuardado.length <= 200 ? subtituloGuardado : null);
  const primeiroParagrafo = htmlParagraphs(rawHtml)
    .map((paragraph) => paragraph.texto)
    .find(
      (texto) =>
        texto &&
        texto !== apresentacao?.tema &&
        texto !== apresentacao?.subtitulo &&
        !/^meus queridos irm[aã]os,?$/i.test(texto) &&
        !/^fonte original:/i.test(texto),
    );
  const excerpt =
    subtitulo ||
    (primeiroParagrafo && primeiroParagrafo.length > 180
      ? `${primeiroParagrafo.slice(0, 180).trim()}…`
      : (primeiroParagrafo ?? ''));
  const slug = item.slug.trim();
  return {
    titulo: (categoria === 'Palavra do Venerável'
      ? palavraTituloPadrao(apresentacao?.tema ?? item.titulo.trim())
      : (apresentacao?.tema ?? item.titulo.trim())
    ).slice(0, 200),
    subtitulo: subtitulo ? subtitulo.slice(0, 500) : null,
    slug,
    categoria,
    assunto: publicAssunto(apresentacao?.tema ?? item.titulo, excerpt),
    imagemCapaUrl: httpsUrlOrNull(item.imagemCapaUrl),
    videoUrl: publicVideoUrl(rawHtml),
    dataPublicacao: item.dataPublicacao ? item.dataPublicacao.toISOString() : null,
    excerpt: excerpt.slice(0, 500),
    href:
      categoria === 'Palavra do Venerável'
        ? `/inicio/palavra-do-veneravel/${slug}`
        : `/inicio/noticias/${slug}`,
    legacyWixUrl:
      httpsUrlOrNull(item.wixPostUrl) ?? `https://www.vl6.com.br/post/${encodeURIComponent(slug)}`,
  };
}

export function selectPublicEditorial(items: EditorialSource[]): {
  noticias: PublicEditorialItem[];
  palavras: PublicEditorialItem[];
} {
  const publicItems = items
    .map(toPublicEditorialItem)
    .filter((item): item is PublicEditorialItem => item !== null)
    .sort((a, b) => (b.dataPublicacao ?? '').localeCompare(a.dataPublicacao ?? ''));
  return {
    noticias: publicItems.filter((item) => item.categoria === 'Notícias'),
    palavras: publicItems.filter((item) => item.categoria === 'Palavra do Venerável'),
  };
}

/** HTML público: remove executável e atributos de evento, mantém o jornal. */
export function sanitizePublicHtml(html: string): string {
  return (
    html
      // Primeiro o par abre/fecha com o conteúdo dentro; depois qualquer tag
      // solta que sobrar. A regex antiga parava no `>` da tag de abertura e
      // deixava o conteúdo do <script> no HTML público.
      .replace(/<(script|style|iframe|object|embed)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
      .replace(/<\/?(script|style|iframe|object|embed|form|button|input|link|meta)\b[^>]*>/gi, '')
      .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/\s(href|src)\s*=\s*(["'])\s*javascript:[\s\S]*?\2/gi, '')
      .replace(/<img\b[^>]*\bsrc\s*=\s*(["'])(?!https:\/\/)[\s\S]*?\1[^>]*>/gi, '')
      .trim()
  );
}

export interface PublicAgendaItem {
  titulo: string;
  dataInicio: string;
  local: string;
  descricaoCurta: string | null;
  capaUrl: string | null;
}

interface AgendaSource {
  titulo: string;
  descricao: string | null;
  local: string;
  dataInicio: Date;
  capaUrl?: string | null;
  nivelAcesso: string;
  tipo: string;
  deletedAt?: Date | null;
}

/** Agenda pública: só evento marcado público; Sessão fechada nunca sai. */
export function selectPublicAgenda(events: AgendaSource[], now = new Date()): PublicAgendaItem[] {
  return events
    .filter(
      (event) =>
        !event.deletedAt &&
        event.nivelAcesso === 'publico' &&
        event.tipo !== 'sessao' &&
        event.dataInicio.getTime() >= now.getTime(),
    )
    .sort((a, b) => a.dataInicio.getTime() - b.dataInicio.getTime())
    .slice(0, 6)
    .map((event) => ({
      titulo: event.titulo.trim().slice(0, 200),
      dataInicio: event.dataInicio.toISOString(),
      local: event.local.trim().slice(0, 200),
      descricaoCurta: event.descricao ? stripHtml(event.descricao).slice(0, 180) || null : null,
      capaUrl: httpsUrlOrNull(event.capaUrl),
    }));
}

export interface PublicGalleryItem {
  id: string;
  caption: string | null;
  altText: string;
  src: string;
}

interface GallerySource {
  id: string;
  mediaType: string;
  caption: string | null;
  altText: string | null;
  accessLevel: string;
  publicacaoStatus: string;
  deletedAt?: Date | null;
}

/** Galeria pública: só foto do Acervo marcada pública e publicada. */
export function selectPublicGallery(media: GallerySource[]): PublicGalleryItem[] {
  return media
    .filter(
      (item) =>
        !item.deletedAt &&
        item.mediaType === 'foto' &&
        item.accessLevel === 'publico' &&
        item.publicacaoStatus === 'publicado',
    )
    .slice(0, 12)
    .map((item) => ({
      id: item.id,
      caption: item.caption?.trim() ? item.caption.trim().slice(0, 200) : null,
      altText: item.altText?.trim() || item.caption?.trim() || 'Fotografia da Verdadeira Luz nº 6',
      src: `/api/public-media/${encodeURIComponent(item.id)}`,
    }));
}

export interface PublicBoardSeat {
  cargo: string;
  cargoLabel: string;
  nome: string;
  fotoUrl: string | null;
  fotoAjuste?: FotoAjuste | null;
  /** Instagram público do perfil do Irmão, quando cadastrado. */
  instagram?: string | null;
}

/** Autor público de uma Palavra, resolvido pelo perfil do Irmão e pela Gestão da época. */
export interface PublicPalavraAutor {
  nome: string | null;
  fotoUrl: string | null;
  gestaoNome: string | null;
  instagram: string | null;
}

/**
 * Comissão cadastrada de uma Gestão, só com nome, descrição pública do
 * cadastro e nome e foto de perfil dos membros (Luís, 31/12/2026). Comissão sem membro resolvido não entra
 * na página: só aparece função/cargo/comissão de quem tiver cadastro
 * (Luís, 16/12/2026).
 */
export interface PublicCommittee {
  id: string;
  nome: string;
  descricao: string | null;
  membros: PublicCommitteeMember[];
}

export interface PublicCommitteeMember {
  nome: string;
  fotoUrl: string | null;
  fotoAjuste?: FotoAjuste | null;
}

/**
 * Endereço próprio de cada Gestão pelo ano (ex.: "2026/2027" vira
 * "2026-2027"). Sem ano no nome, cai para o ano de início do cadastro,
 * para nenhuma Gestão cadastrada ficar sem página.
 */
export function gestaoSlug(nome: string, periodoInicioIso?: string | null): string {
  const anos = nome.match(/\d{4}/g);
  if (anos && anos.length >= 2) return `${anos[0]}-${anos[1]}`;
  if (anos && anos.length === 1) return anos[0]!;
  const inicio = periodoInicioIso ? new Date(periodoInicioIso) : null;
  if (inicio && !Number.isNaN(inicio.getTime())) return String(inicio.getUTCFullYear());
  return (
    normalizeLabel(nome)
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'gestao'
  );
}

/**
 * Matérias de uma Gestão conforme início e fim do cadastro dela:
 * memória virtual da Loja, cada Gestão guarda o que ocorreu no seu
 * período, sem misturar com a Gestão vizinha.
 */
export function editorialInGestaoPeriod(
  items: PublicEditorialItem[],
  periodoInicioIso: string,
  periodoFimIso: string,
): PublicEditorialItem[] {
  const inicio = new Date(periodoInicioIso).getTime();
  const fim = fimDoPeriodo(periodoFimIso).getTime();
  return items.filter((item) => {
    if (!item.dataPublicacao) return false;
    const publicada = new Date(item.dataPublicacao).getTime();
    return publicada >= inicio && publicada <= fim;
  });
}

/**
 * Mapa de vínculos com o Wix atual (vl6.com.br). O Wix continua no ar como
 * reserva e banco de arquivos até Luís aprovar o corte de domínio; estes
 * são os destinos correspondentes no Portal para não quebrar endereços
 * quando o corte acontecer. Posts antigos: `/post/<slug>` cai na leitura
 * pública do Portal (Notícia ou Palavra, conforme a editoria do slug).
 */
export const LEGACY_WIX_LINKS = [
  { label: 'Página inicial', wix: 'https://www.vl6.com.br/', portal: '/inicio' },
  {
    label: 'Notícias',
    wix: 'https://www.vl6.com.br/blog/categories/notícias',
    portal: '/inicio/noticias',
  },
  {
    label: 'Palavra do Venerável',
    wix: 'https://www.vl6.com.br/blog/categories/palavra-do-veneravel',
    portal: '/inicio/palavra-do-veneravel',
  },
  { label: 'A Maçonaria', wix: 'https://www.vl6.com.br/amaconaria', portal: '/inicio/a-maconaria' },
  { label: 'História', wix: 'https://www.vl6.com.br/historia', portal: '/inicio/historia' },
  {
    label: 'Ex-Veneráveis',
    wix: 'https://www.vl6.com.br/exveneraveis',
    portal: '/inicio/gestoes#galeria-de-honra',
  },
  {
    label: 'Linha do Tempo',
    wix: 'https://www.vl6.com.br/linhadotempo',
    portal: '/inicio/linha-do-tempo',
  },
  { label: 'Contato', wix: 'https://www.vl6.com.br/contact-5', portal: '/inicio/contato' },
  { label: 'Gestões', wix: null, portal: '/inicio/gestoes' },
  { label: 'Área do Irmão', wix: null, portal: '/login' },
] as const;

export function mapLegacyWixPath(pathname: string): string | null {
  const path = decodeURIComponent(pathname).replace(/\/+$/, '') || '/';
  if (path === '/') return '/inicio';
  if (path === '/amaconaria') return '/inicio/a-maconaria';
  if (path === '/historia') return '/inicio/historia';
  if (path === '/exveneraveis') return '/inicio/gestoes#galeria-de-honra';
  if (path === '/linhadotempo') return '/inicio/linha-do-tempo';
  if (path === '/contact-5') return '/inicio/contato';
  if (path === '/blog' || path === '/blog/categories/notícias' || path === '/noticias') {
    return '/inicio/noticias';
  }
  if (path === '/blog/categories/palavra-do-veneravel') return '/inicio/palavra-do-veneravel';
  const post = path.match(/^\/post\/(.+)$/);
  if (post) {
    const slug = post[1]!;
    return normalizeLabel(slug).startsWith('palavra-do-veneravel')
      ? `/inicio/palavra-do-veneravel/${slug}`
      : `/inicio/noticias/${slug}`;
  }
  return null;
}

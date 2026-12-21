import { PALAVRA_DO_VENERAVEL_CATEGORIA, type News } from '@vl6/domain';
import { negritoParaAsteriscos, negritoPorAsteriscos } from './palavra-negrito';

export { PALAVRA_DO_VENERAVEL_CATEGORIA };

/**
 * Palavra do Venerável é uma editoria própria, não uma notícia.
 *
 * No blog público (Wix) ela já vive na categoria "Palavra do Venerável",
 * separada de "Notícias", com título no padrão "Palavra do Venerável -
 * DD/MM/AAAA", tema em destaque, saudação, parágrafos espaçados e bloco de
 * assinatura da Gestão. No Portal fechado ela usa a mesma coleção de
 * conteúdo, mas sempre com esta categoria, e nenhuma tela mistura as duas
 * editorias: a primeira tela mostra só a Palavra no destaque do Venerável,
 * Notícias mostra só notícias e as palavras anteriores têm página própria.
 */
function normalizar(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** Reconhece a Palavra pela categoria própria ou pelo padrão de título/slug. */
export function isPalavraDoVeneravel(item: {
  categoria?: string | null;
  titulo: string;
  slug: string;
}): boolean {
  if (
    item.categoria &&
    normalizar(item.categoria) === normalizar(PALAVRA_DO_VENERAVEL_CATEGORIA)
  ) {
    return true;
  }
  const titulo = normalizar(item.titulo);
  const slug = normalizar(item.slug);
  return (
    titulo.startsWith('palavra do veneravel') || slug.startsWith('palavra-do-veneravel')
  );
}

/** Separa as duas editorias uma única vez, antes de qualquer tela renderizar. */
export function splitPalavraENoticias(items: News[]): {
  palavra: News[];
  noticias: News[];
} {
  const palavra: News[] = [];
  const noticias: News[] = [];
  for (const item of items) {
    if (isPalavraDoVeneravel(item)) palavra.push(item);
    else noticias.push(item);
  }
  return { palavra, noticias };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface PalavraDoVeneravelInput {
  /** Tema da semana, como "O que levaremos para o próximo ano?". */
  tema: string;
  /** Linha de apoio opcional, logo abaixo do tema. */
  subtitulo: string | null;
  /** Texto em parágrafos simples, separados por linha em branco. */
  texto: string;
  /** Nome de quem assina, resolvido da Gestão vigente no servidor. */
  veneravelNome: string;
  /**
   * Cargo de quem assina na Gestão vigente. O Venerável assina como
   * "Venerável Mestre"; o substituto escolhido na tela assina com o cargo
   * dele, identificado como substituto. Ausente mantém o padrão antigo.
   */
  assinanteCargoLabel?: string | null;
  /** true quando quem assina é o substituto, não o Venerável. */
  assinanteSubstituto?: boolean;
  /** Gestão vigente, como "2026/2027". */
  gestaoNome: string | null;
}

/**
 * Monta o HTML da Palavra sempre no mesmo padrão editorial de hoje:
 * tema em destaque, subtítulo em itálico quando houver, saudação,
 * parágrafos espaçados e assinatura da Gestão. O Venerável escreve só o
 * texto; fonte, cor e espaçamento nunca dependem dele.
 */
function semAsteriscos(texto: string): string {
  return texto.replace(/\*/g, '').replace(/[“”"]/g, '').trim();
}

/** "Meus queridos Irmãos," e variações curtas, como "... e amigos,". */
export function ehSaudacao(paragrafo: string): boolean {
  const texto = semAsteriscos(paragrafo);
  return texto.length <= 80 && /^meus (queridos|estimados|caros)\b/i.test(texto);
}

/**
 * A assinatura entra sempre pelo cadastro da Gestão. Se o autor colou a
 * dele no fim do texto (nome, "Venerável Mestre", Loja, lema), sai aqui
 * para não aparecer duas vezes (Luís, 21/12/2026).
 */
function semAssinaturaColada(paragrafos: string[]): string[] {
  const resultado = [...paragrafos];
  while (resultado.length > 0) {
    const ultimo = semAsteriscos(resultado[resultado.length - 1]!);
    const lema = /^fortalecendo la[cç]os,? construindo o futuro\.?$/i.test(ultimo);
    const assinatura =
      /vener[aá]vel mestre/i.test(ultimo) && ultimo.split('\n').length >= 2 && ultimo.length <= 240;
    if (!lema && !assinatura) break;
    resultado.pop();
  }
  return resultado;
}

export function buildPalavraDoVeneravelHtml(input: PalavraDoVeneravelInput): string {
  const tema = input.tema.trim().toLocaleUpperCase('pt-BR');
  const paragrafos = semAssinaturaColada(
    input.texto
      .split(/\n\s*\n/)
      .map((paragrafo) => paragrafo.trim())
      .filter(Boolean),
  );
  // A saudação entra pelo modelo; se ele já escreveu a dele ("Meus queridos
  // Irmãos e amigos,"), fica só a dele.
  const autorSaudou = ehSaudacao(paragrafos[0] ?? '');

  const blocos: string[] = [`<p><strong>${escapeHtml(tema)}</strong></p>`];
  if (input.subtitulo?.trim()) {
    blocos.push(`<p><em>${escapeHtml(input.subtitulo.trim())}</em></p>`);
  }
  if (!autorSaudou) blocos.push('<p>Meus queridos Irmãos,</p>');
  for (const paragrafo of paragrafos) {
    blocos.push(`<p>${negritoPorAsteriscos(escapeHtml(paragrafo)).replace(/\n/g, '<br />')}</p>`);
  }
  blocos.push(
    [
      `<p><strong>${escapeHtml(input.veneravelNome)}</strong><br />`,
      input.assinanteSubstituto && input.assinanteCargoLabel
        ? `${escapeHtml(input.assinanteCargoLabel)}, substituto do Venerável Mestre<br />`
        : 'Venerável Mestre<br />',
      'Loja Maçônica Verdadeira Luz nº 06',
      input.gestaoNome ? `<br />Gestão ${escapeHtml(input.gestaoNome)}` : '',
      '<br /><em>“Fortalecendo Laços, Construindo o Futuro.”</em></p>',
    ].join(''),
  );
  return blocos.join('\n');
}

/** Dia/mês/ano no fuso da Loja, para o título não virar o dia à noite. */
function dataNaLoja(data: Date): { dia: string; mes: string; ano: string } {
  const partes = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'America/Sao_Paulo',
  }).formatToParts(data);
  const get = (type: string) => partes.find((parte) => parte.type === type)?.value ?? '';
  return { dia: get('day'), mes: get('month'), ano: get('year') };
}

/** Título no padrão de hoje: "Palavra do Venerável - DD/MM/AAAA". */
export function palavraDoVeneravelTitulo(data: Date): string {
  const { dia, mes, ano } = dataNaLoja(data);
  return `Palavra do Venerável - ${dia}/${mes}/${ano}`;
}

/** Endereço no padrão de hoje: "palavra-do-veneravel-DD-MM-AAAA". */
export function palavraDoVeneravelSlug(data: Date): string {
  const { dia, mes, ano } = dataNaLoja(data);
  return `palavra-do-veneravel-${dia}-${mes}-${ano}`;
}

function decodeHtml(value: string): string {
  return value
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .trim();
}

/**
 * Lê de volta um rascunho gravado no padrão da Palavra para o Venerável
 * continuar escrevendo no mesmo formulário simples, sem ver HTML.
 */
export function parsePalavraDoVeneravelHtml(conteudoHtml: string): {
  tema: string;
  texto: string;
} {
  const paragrafos = [...conteudoHtml.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)].map(
    (match) => match[1] ?? '',
  );
  let tema = '';
  const texto: string[] = [];
  paragrafos.forEach((paragrafo, index) => {
    const limpo = decodeHtml(index === 0 ? paragrafo : negritoParaAsteriscos(paragrafo));
    if (!limpo) return;
    if (index === 0 && /<strong>/i.test(paragrafo)) {
      tema = limpo.charAt(0) + limpo.slice(1).toLocaleLowerCase('pt-BR');
      return;
    }
    if (/^meus queridos irm[aã]os,?$/i.test(limpo)) return;
    if (limpo.includes('Venerável Mestre') && limpo.includes('Verdadeira Luz')) return;
    if (/^<em>/.test(paragrafo.trim()) && texto.length === 0 && index <= 1) return;
    texto.push(limpo);
  });
  return { tema, texto: texto.join('\n\n') };
}

/** Endereço de leitura na editoria certa: Palavra nunca abre como notícia. */
export function editorialHref(item: {
  categoria?: string | null;
  titulo: string;
  slug: string;
}): string {
  return isPalavraDoVeneravel(item)
    ? `/palavra-do-veneravel/${item.slug}`
    : `/noticias/${item.slug}`;
}

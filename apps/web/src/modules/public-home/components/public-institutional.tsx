import { PublicShare } from './public-share';
import type { BlocoInstitucional } from '../lib/institutional-content';

function ehTitulo(bloco: BlocoInstitucional): boolean {
  if (bloco.tipo === 'titulo') return true;
  const texto = bloco.texto.trim();
  // No texto de A Maçonaria os títulos de seção vieram como parágrafo
  // curto, sem ponto final. A regra só muda a apresentação, não o texto.
  return (
    texto.length <= 70 &&
    /^[A-ZÁÉÍÓÚÂÊÔÃÕÇ]/.test(texto) &&
    !/[.;:]$/.test(texto) &&
    !texto.startsWith('"')
  );
}

function slugify(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Texto institucional integral já existente, no modelo: índice lateral
 * com as âncoras dos títulos e artigo serifado. Os dois primeiros
 * parágrafos de chamada do texto atual não repetem o cabeçalho da
 * página quando `pularChamada` é usado.
 */
export function PublicInstitutionalText({
  blocos,
  pularChamada = 0,
  compartilharPath,
  compartilharTitulo,
}: {
  blocos: BlocoInstitucional[];
  pularChamada?: number;
  compartilharPath?: string;
  compartilharTitulo?: string;
}) {
  const visiveis = blocos.slice(pularChamada);
  const titulos = visiveis.filter(ehTitulo);
  return (
    <div className="vl6-side">
      <aside className="vl6-toc" aria-label="Nesta página">
        <p className="vl6-eyebrow" style={{ marginBottom: 12 }}>
          Nesta página
        </p>
        {titulos.map((bloco) => (
          <a key={bloco.texto} href={`#${slugify(bloco.texto)}`}>
            {bloco.texto}
          </a>
        ))}
      </aside>
      <div className="vl6-texto min-w-0">
        {visiveis.map((bloco, index) => {
          if (ehTitulo(bloco)) {
            return (
              <h2 key={`${bloco.texto}-${index}`} id={slugify(bloco.texto)}>
                {bloco.texto}
              </h2>
            );
          }
          const citacao = bloco.texto.startsWith('"');
          return citacao ? (
            <blockquote key={index} className="vl6-quote">
              {bloco.texto}
            </blockquote>
          ) : (
            <p key={index}>{bloco.texto}</p>
          );
        })}
        {compartilharPath && compartilharTitulo && (
          <PublicShare path={compartilharPath} titulo={compartilharTitulo} />
        )}
      </div>
    </div>
  );
}

/**
 * Figura institucional padrão das páginas da Loja, aprovada por Luís em
 * 17/12/2026 (opção 3): véu dourado curto sobre a parte inferior da foto
 * e cartão de legenda sobreposto, com filete dourado. Reutilizar neste
 * tipo de página ao incluir novas imagens, sem esconder o assunto da foto.
 * O retrato opcional compõe a legenda quando a imagem homenageia uma
 * pessoa, usando somente foto já existente no cadastro ou na galeria.
 */
export function PublicInstitutionalFigure({
  src,
  alt,
  width,
  height,
  eyebrow,
  titulo,
  texto,
  retratoSrc,
  retratoAlt,
  retratoLegenda,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  eyebrow: string;
  titulo: string;
  texto: string;
  retratoSrc?: string | null;
  retratoAlt?: string;
  retratoLegenda?: string;
}) {
  return (
    <figure className="vl6-figura-institucional">
      <div className="vl6-figura-institucional-foto">
        <img src={src} alt={alt} width={width} height={height} loading="lazy" />
        <div aria-hidden className="vl6-figura-institucional-veu" />
      </div>
      <figcaption className="vl6-figura-institucional-cartao">
        <div className="vl6-figura-institucional-texto">
          <span className="vl6-figura-institucional-eyebrow">{eyebrow}</span>
          <span className="vl6-figura-institucional-titulo">{titulo}</span>
          <span className="vl6-figura-institucional-descricao">{texto}</span>
        </div>
        {retratoSrc && (
          <span className="vl6-figura-institucional-retrato">
            <img src={retratoSrc} alt={retratoAlt ?? ''} loading="lazy" />
            {retratoLegenda && <span>{retratoLegenda}</span>}
          </span>
        )}
      </figcaption>
    </figure>
  );
}

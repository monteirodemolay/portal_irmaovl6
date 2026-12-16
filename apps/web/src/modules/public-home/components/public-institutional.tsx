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
        {compartilharPath && compartilharTitulo && (
          <div style={{ marginTop: 28 }}>
            <PublicShare path={compartilharPath} titulo={compartilharTitulo} />
          </div>
        )}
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
          <div style={{ marginTop: 44 }}>
            <PublicShare path={compartilharPath} titulo={compartilharTitulo} />
          </div>
        )}
      </div>
    </div>
  );
}

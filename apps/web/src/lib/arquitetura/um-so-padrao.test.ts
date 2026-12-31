import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Guarda do padrão único (docs/architecture/41). Impede que uma tela nova
 * nasça fora do padrão ou que um módulo volte a depender de outro em círculo.
 * As listas de exceção só podem diminuir.
 */
const RAIZ = join(__dirname, '..', '..');
const DOMINIO = join(RAIZ, '..', '..', '..', 'packages', 'domain', 'src', 'modules');

function arquivos(dir: string): string[] {
  return readdirSync(dir).flatMap((nome) => {
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) return arquivos(caminho);
    return /\.tsx?$/.test(nome) && !nome.includes('.test.') ? [caminho] : [];
  });
}

const telas = arquivos(RAIZ)
  .filter((f) => f.endsWith('.tsx'))
  .map((f) => ({ nome: relative(RAIZ, f).replaceAll('\\', '/'), texto: readFileSync(f, 'utf8') }));

/** Cripta e cerimônia têm cena própria, aprovada à parte. */
const CENA_PROPRIA = /cripta|projetor|global-error/;

function ciclos(raiz: string, importacao: RegExp): string[] {
  const usa = new Map<string, Set<string>>();
  for (const f of arquivos(raiz)) {
    const modulo = relative(raiz, f).split(/[\\/]/)[0]!;
    for (const [, outro] of readFileSync(f, 'utf8').matchAll(importacao)) {
      if (outro && outro !== modulo) {
        if (!usa.has(modulo)) usa.set(modulo, new Set());
        usa.get(modulo)!.add(outro);
      }
    }
  }
  const pares = new Set<string>();
  for (const [a, outros] of usa)
    for (const b of outros) if (usa.get(b)?.has(a)) pares.add([a, b].sort().join(' e '));
  return [...pares].sort();
}

describe('um só padrão', () => {
  it('nenhuma tela usa tema escuro próprio', () => {
    expect(telas.filter((t) => /["'`\s]dark:[a-z]/.test(t.texto)).map((t) => t.nome)).toEqual([]);
  });

  it('título de tela usa a classe única', () => {
    const fora = telas
      .filter((t) => /^(app\/admin|app\/\(member\)|modules)\//.test(t.nome))
      .filter((t) => !CENA_PROPRIA.test(t.nome))
      .filter((t) =>
        [...t.texto.matchAll(/<h1\b[^>]*className="([^"]*)"/g)].some(
          ([, classe]) => !/vl6-titulo-tela|vl6-h1|sr-only/.test(classe!),
        ),
      )
      .map((t) => t.nome);
    expect(fora).toEqual(TITULOS_A_CONVERTER);
  });

  it('nenhum texto menor que 11 px', () => {
    const fora = telas
      .filter((t) => !CENA_PROPRIA.test(t.nome) && /text-\[(?:[1-9]|10)px\]/.test(t.texto))
      .map((t) => t.nome);
    expect(fora).toEqual(LETRA_PEQUENA);
  });
});

describe('módulos sem dependência circular nova', () => {
  it('telas', () => {
    expect(ciclos(join(RAIZ, 'modules'), /@\/modules\/([a-z-]+)\//g)).toEqual(CICLOS_TELAS);
  });
  it('regras de negócio', () => {
    expect(ciclos(DOMINIO, /from '\.\.\/\.\.\/([a-z-]+)\//g)).toEqual(CICLOS_DOMINIO);
  });
});

const TITULOS_A_CONVERTER: string[] = [];
const LETRA_PEQUENA: string[] = [];
/** Situação de 31/12/2026. Só pode diminuir: ver as fases no documento 41. */
const CICLOS_TELAS: string[] = ['agenda e archive'];
const CICLOS_DOMINIO: string[] = [
  'agenda e governance',
  'archive e governance',
  'archive e membership',
  'central e family-legacy',
  'governance e membership',
  'identity-access e membership',
  'identity-access e notification',
];

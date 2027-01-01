import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { COLECOES_DO_BACKUP, FORA_DO_BACKUP, ehColecaoDaCripta } from './colecoes-do-backup';

const SRC = fileURLToPath(new URL('../../../../', import.meta.url));
const INFRA = fileURLToPath(new URL('../../../../../../../packages/infra/src', import.meta.url));

function arquivos(dir: string): string[] {
  return readdirSync(dir).flatMap((nome) => {
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) return arquivos(caminho);
    return /\.tsx?$/.test(nome) && !/\.test\./.test(nome) ? [caminho] : [];
  });
}

/** Nomes de coleção escritos no código: `.collection('x')`, `COLLECTION = 'x'` e `COLECAO = 'x'`. */
function colecoesDoCodigo(): Map<string, string> {
  const achadas = new Map<string, string>();
  for (const arquivo of [...arquivos(INFRA), ...arquivos(SRC)]) {
    const texto = readFileSync(arquivo, 'utf8');
    for (const m of texto.matchAll(
      /\.collection\(\s*'([a-zA-Z]\w*)'|\b(?:COLLECTION|COLECAO)\w*\s*=\s*'(\w+)'/g,
    ))
      achadas.set((m[1] ?? m[2])!, arquivo);
    for (const bloco of texto.matchAll(/\b\w*COLLECTIONS\s*=\s*\{([^}]*)\}/g))
      for (const m of bloco[1]!.matchAll(/:\s*'(\w+)'/g)) achadas.set(m[1]!, arquivo);
  }
  return achadas;
}

describe('coleções da cópia de segurança', () => {
  const noCodigo = colecoesDoCodigo();

  it('toda coleção do banco está na cópia ou fora dela com motivo escrito', () => {
    const semDecisao = [...noCodigo]
      .filter(([nome]) => !ehColecaoDaCripta(nome))
      .filter(([nome]) => !/^Portal/.test(nome)) // Métricas guardadas no Wix, não no Firestore.
      .filter(([nome]) => !COLECOES_DO_BACKUP.includes(nome) && !(nome in FORA_DO_BACKUP))
      .map(([nome, arquivo]) => `${nome} (${arquivo})`);
    expect(semDecisao).toEqual([]);
  });

  it('a cópia não pede coleção que o código não usa', () => {
    expect(COLECOES_DO_BACKUP.filter((nome) => !noCodigo.has(nome))).toEqual([]);
  });

  it('não repete coleção, nem põe a mesma nas duas listas, nem leva a Cripta', () => {
    expect(new Set(COLECOES_DO_BACKUP).size).toBe(COLECOES_DO_BACKUP.length);
    expect(COLECOES_DO_BACKUP.filter((nome) => nome in FORA_DO_BACKUP)).toEqual([]);
    expect(COLECOES_DO_BACKUP.filter(ehColecaoDaCripta)).toEqual([]);
  });
});

import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { seloDoGrau } from './graus-filosoficos';

const OFICIAIS = [1, 2, 3, 4, 14, 18, 30, 31, 32, 33];

describe('seloDoGrau', () => {
  it('graus simbólicos colocados pela Loja usam o ícone oficial', () => {
    expect(seloDoGrau('aprendiz', null)).toMatchObject({ numero: 1, nome: 'Aprendiz Maçom', oficial: true });
    expect(seloDoGrau('companheiro', null)).toMatchObject({ numero: 2, nome: 'Companheiro Maçom' });
    expect(seloDoGrau('mestre', null)).toMatchObject({ numero: 3, nome: 'Mestre Maçom' });
  });

  it('grau filosófico só vale para Mestre', () => {
    expect(seloDoGrau('companheiro', 18).numero).toBe(2);
    expect(seloDoGrau('aprendiz', 33).numero).toBe(1);
  });

  it('ignora grau fora de 4 a 33', () => {
    expect(seloDoGrau('mestre', 3).numero).toBe(3);
    expect(seloDoGrau('mestre', 34).numero).toBe(3);
  });

  it.each(Array.from({ length: 30 }, (_, i) => i + 4))(
    'grau %i: ícone oficial só do kit, senão selo numerado VL6 que existe',
    (grau) => {
      const selo = seloDoGrau('mestre', grau);
      expect(selo.numero).toBe(grau);
      expect(selo.nome.startsWith(`${grau}º `)).toBe(true);
      if (OFICIAIS.includes(grau)) {
        expect(selo.oficial).toBe(true);
        expect(selo.icone).toMatch(/^https:\/\/static\.wixstatic\.com\/media\/fda302_/);
      } else {
        expect(selo.oficial).toBe(false);
        const arquivo = `/graus/grau-${String(grau).padStart(2, '0')}.svg`;
        expect(selo.icone).toBe(arquivo);
        expect(existsSync(join(__dirname, '../../../public', arquivo))).toBe(true);
      }
    },
  );

  it('nunca repete o ícone de um grau em outro', () => {
    const icones = Array.from({ length: 30 }, (_, i) => seloDoGrau('mestre', i + 4).icone);
    expect(new Set(icones).size).toBe(30);
  });
});

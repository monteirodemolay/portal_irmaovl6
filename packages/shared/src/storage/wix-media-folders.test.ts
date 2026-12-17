import { describe, expect, it } from 'vitest';
import { buildWixMediaFolderPath, cleanWixFolderName } from './wix-media-folders';

describe('buildWixMediaFolderPath', () => {
  it('evento vai para ano, mês e pasta datada com o nome', () => {
    expect(
      buildWixMediaFolderPath({
        tipo: 'evento',
        data: new Date('2026-12-11T23:00:00-03:00'),
        titulo: 'Confraternização 2026',
      }),
    ).toEqual(['2026', '12 - Dezembro', '2026-12-11 Confraternização 2026']);
  });

  it('usa o fuso de Brasília, não o UTC', () => {
    // 01/09 às 00:30 UTC ainda é 31/08 em Brasília.
    expect(
      buildWixMediaFolderPath({
        tipo: 'evento',
        data: new Date('2026-09-01T00:30:00Z'),
        titulo: 'Sessão',
      }),
    ).toEqual(['2026', '08 - Agosto', '2026-08-31 Sessão']);
  });

  it('envio do mês sem evento fica na categoria do mês', () => {
    expect(
      buildWixMediaFolderPath({
        tipo: 'mes',
        data: new Date('2026-03-10T12:00:00-03:00'),
        categoria: 'Capas de eventos',
      }),
    ).toEqual(['2026', '03 - Março', 'Capas de eventos']);
  });

  it('institucional e restrito ficam fora das datas', () => {
    expect(buildWixMediaFolderPath({ tipo: 'institucional', categoria: 'Logos' })).toEqual([
      'Institucional',
      'Logos',
    ]);
    expect(buildWixMediaFolderPath({ tipo: 'restrito', categoria: 'Fotos de Irmãos' })).toEqual([
      'Portal do Irmão - Restrito',
      'Fotos de Irmãos',
    ]);
    expect(
      buildWixMediaFolderPath({ tipo: 'perfil', nomeIrmao: 'Luís Eduardo Monteiro Lima' }),
    ).toEqual(['Fotos de perfil', 'Luís Eduardo Monteiro Lima']);
  });
});

describe('cleanWixFolderName', () => {
  it('troca barras, junta espaços e limita o tamanho', () => {
    expect(cleanWixFolderName('  Posse   26/07/2026 ')).toBe('Posse 26-07-2026');
    expect(cleanWixFolderName('')).toBe('Sem título');
    expect(cleanWixFolderName('a'.repeat(120))).toHaveLength(80);
  });
});

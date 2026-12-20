import { describe, expect, it } from 'vitest';
import { calcularDiferencas, nomeDoRegistro } from './diferencas';

describe('calcularDiferencas', () => {
  it('mostra só os campos que mudaram, sem os de controle', () => {
    const antes = { id: 'x', nomeCompleto: 'Jose Silva', cim: '1', updatedAt: new Date(1) };
    const depois = { id: 'x', nomeCompleto: 'José Silva', cim: '1', updatedAt: new Date(2) };
    expect(calcularDiferencas(antes, depois)).toEqual([
      { campo: 'nomeCompleto', rotulo: 'Nome completo', antes: 'Jose Silva', depois: 'José Silva' },
    ]);
  });

  it('na exclusão definitiva mostra o que existia', () => {
    const diff = calcularDiferencas({ titulo: 'Aviso', status: 'publicado' }, null);
    expect(diff.map((d) => d.depois)).toEqual(['(vazio)', '(vazio)']);
  });

  it('acha o nome do registro', () => {
    expect(nomeDoRegistro(null, { nomeCompleto: 'Ivan' })).toBe('Ivan');
    expect(nomeDoRegistro({ titulo: 'Notícia' }, null)).toBe('Notícia');
    expect(nomeDoRegistro({ cargo: 'veneravel_mestre' }, null)).toBe('Venerável Mestre');
  });
});

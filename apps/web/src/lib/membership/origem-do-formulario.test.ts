import { describe, expect, it } from 'vitest';
import { origemDoFormulario } from './origem-do-formulario';

const form = (d: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(d)) f.set(k, v);
  return f;
};
const gravada = { lojaIniciacao: 'Loja Exemplo nº 1', grauIngresso: 'mestre' as const };

describe('pergunta "Iniciou na nossa Loja?"', () => {
  it('formulário sem a pergunta preserva a origem gravada', () => {
    expect(origemDoFormulario(form({ cim: '1' }), gravada).origem).toMatchObject(gravada);
  });
  it('resposta sim limpa a origem', () => {
    const r = origemDoFormulario(form({ iniciouNaNossaLoja: 'sim' }), gravada);
    expect(r).toMatchObject({ erro: null, origem: { lojaIniciacao: null, grauIngresso: null } });
  });
  it('resposta não exige o nome da Loja', () => {
    expect(origemDoFormulario(form({ iniciouNaNossaLoja: 'nao' }), null).erro).toContain('Loja');
  });
  it('lê todos os campos', () => {
    const r = origemDoFormulario(
      form({
        iniciouNaNossaLoja: 'nao',
        lojaIniciacao: ' Loja Exemplo nº 1 ',
        lojaIniciacaoOriente: 'Jataí, GO',
        dataIngressoLoja: '2020-03-10',
        grauIngresso: 'companheiro',
      }),
      null,
    );
    expect(r.erro).toBeNull();
    expect(r.origem).toEqual({
      lojaIniciacao: 'Loja Exemplo nº 1',
      lojaIniciacaoOriente: 'Jataí, GO',
      lojaIniciacaoPotencia: null,
      dataIngressoLoja: new Date('2020-03-10T00:00:00Z'),
      grauIngresso: 'companheiro',
    });
  });
});

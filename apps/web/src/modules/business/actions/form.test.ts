import { describe, expect, it } from 'vitest';
import { link, lista, str, youtube } from './form';

describe('formulários do VL6 Business', () => {
  it('link só aceita http(s) e completa o protocolo', () => {
    expect(link('exemplo.com.br')).toBe('https://exemplo.com.br/');
    expect(link('javascript:alert(1)')).toBeNull();
  });

  it('vídeo só do YouTube', () => {
    expect(youtube('https://youtu.be/abc')).toBe('https://youtu.be/abc');
    expect(youtube('https://vimeo.com/1')).toBeNull();
  });

  it('lista ignora JSON inválido e itens vazios', () => {
    const f = new FormData();
    f.set('x', JSON.stringify([{ nome: 'Ana' }, { nome: '' }, 'lixo']));
    expect(lista(f, 'x', (i) => (str(i, 'nome') ? { nome: str(i, 'nome') } : null))).toEqual([
      { nome: 'Ana' },
    ]);
    f.set('x', '{quebrado');
    expect(lista(f, 'x', () => ({}))).toEqual([]);
  });
});

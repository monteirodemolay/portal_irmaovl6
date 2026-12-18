import { describe, expect, it } from 'vitest';
import { loginUrlWithRedirect, safeInternalRedirect } from './login-redirect';

describe('safeInternalRedirect', () => {
  it('aceita caminho interno com busca e âncora', () => {
    expect(safeInternalRedirect('/portal/agenda?mes=1#hoje')).toBe('/portal/agenda?mes=1#hoje');
    expect(safeInternalRedirect('/palavra-do-veneravel/publicar')).toBe(
      '/palavra-do-veneravel/publicar',
    );
  });

  it('recusa tabulação, quebra de linha e outros caracteres de controle', () => {
    expect(safeInternalRedirect('/\t/site.externo')).toBeNull();
    expect(safeInternalRedirect('/\n/site.externo')).toBeNull();
    expect(safeInternalRedirect('/\r/site.externo')).toBeNull();
    expect(safeInternalRedirect('/\u0000/site.externo')).toBeNull();
  });

  it('recusa barra dupla, barra invertida e endereço absoluto', () => {
    expect(safeInternalRedirect('//site.externo')).toBeNull();
    expect(safeInternalRedirect('/\\site.externo')).toBeNull();
    expect(safeInternalRedirect('https://site.externo')).toBeNull();
    expect(safeInternalRedirect('javascript:alert(1)')).toBeNull();
  });

  it('recusa voltar para o próprio login', () => {
    expect(safeInternalRedirect('/login')).toBeNull();
    expect(safeInternalRedirect('/login?redirect=/portal')).toBeNull();
    expect(safeInternalRedirect('/./login')).toBeNull();
  });

  it('monta o link de login só com destino seguro', () => {
    expect(loginUrlWithRedirect('/portal')).toBe('/login?redirect=%2Fportal');
    expect(loginUrlWithRedirect('/\t/site.externo')).toBe('/login');
  });
});

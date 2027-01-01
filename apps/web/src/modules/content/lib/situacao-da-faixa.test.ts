import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }));

import { isTopBannerVisible, situacaoDaFaixa } from './top-banner';

const faixa = { texto: 'Recesso', inicio: '', saida: '2027-01-24', ativo: true };
const antes = new Date('2027-01-10T12:00:00Z');

describe('situação da faixa do Site', () => {
  it('usa o vocabulário único e nunca diz Publicado depois da saída', () => {
    expect(situacaoDaFaixa(faixa, antes)).toBe('publicado');
    expect(situacaoDaFaixa({ ...faixa, ativo: false }, antes)).toBe('rascunho');
    expect(situacaoDaFaixa({ ...faixa, texto: ' ' }, antes)).toBe('rascunho');
    const saida = new Date('2027-01-24T03:00:00Z');
    expect(situacaoDaFaixa(faixa, saida)).toBe('encerrado');
    expect(isTopBannerVisible(faixa, saida)).toBe(false);
  });
});

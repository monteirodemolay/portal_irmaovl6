import { describe, expect, it, vi } from 'vitest';
import { criarMemoriaCurta } from './memoria-curta';

describe('memória curta da busca', () => {
  it('lê uma vez dentro do prazo, mesmo com buscas ao mesmo tempo', async () => {
    let agora = 0;
    const ler = vi.fn(async () => 'lista');
    const guardar = criarMemoriaCurta<string>(1000, () => agora);
    await Promise.all([guardar('loja', ler), guardar('loja', ler)]);
    agora = 999;
    await guardar('loja', ler);
    expect(ler).toHaveBeenCalledTimes(1);
    agora = 1000;
    await guardar('loja', ler);
    expect(ler).toHaveBeenCalledTimes(2);
  });

  it('separa as chaves e não guarda falha', async () => {
    const guardar = criarMemoriaCurta<string>(1000);
    await expect(guardar('a', () => Promise.reject(new Error('cota')))).rejects.toThrow('cota');
    await expect(guardar('a', async () => 'ok')).resolves.toBe('ok');
    await expect(guardar('b', async () => 'outra')).resolves.toBe('outra');
  });
});

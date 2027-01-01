import { describe, expect, it } from 'vitest';
import { conferirCopia } from './conferir-copia';

const enviada = Buffer.from('copia');
const url = async () => 'https://exemplo.test/copia.zip';

describe('conferirCopia', () => {
  it('aceita a cópia igual, mesmo que demore a ficar disponível', async () => {
    const respostas = [new Response(null, { status: 404 }), new Response('copia')];
    await expect(
      conferirCopia(enviada, url, { espera: 0, baixar: async () => respostas.shift()! }),
    ).resolves.toBeUndefined();
  });

  it('recusa a cópia diferente ou que não baixa', async () => {
    for (const baixar of [
      async () => new Response('copi'),
      async () => new Response(null, { status: 403 }),
    ]) {
      await expect(
        conferirCopia(enviada, url, { espera: 0, tentativas: 2, baixar }),
      ).rejects.toThrow('não conferiu');
    }
  });
});

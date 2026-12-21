import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { middleware } from '@/middleware';

/**
 * Imagem fixa da Palavra do Venerável na página inicial (Luís, 21/12/2026):
 * toda Palavra nova publicada não pode quebrar a imagem. Se alguém trocar o
 * endereço, apagar o arquivo ou o endereço voltar a ser tratado como página,
 * estes testes falham e a publicação não segue.
 */
const ARQUIVO = '/inicio/banner-palavra-do-veneravel.webp';

describe('imagem fixa da Palavra do Venerável', () => {
  it('a página inicial usa sempre a mesma imagem fixa', () => {
    const pagina = readFileSync(fileURLToPath(new URL('./page.tsx', import.meta.url)), 'utf8');
    expect(pagina).toContain(`src="${ARQUIVO}"`);
  });

  it('o arquivo existe e é uma imagem WebP de verdade', () => {
    const bytes = readFileSync(
      fileURLToPath(new URL(`../../../public${ARQUIVO}`, import.meta.url)),
    );
    expect(bytes.length).toBeGreaterThan(10_000);
    expect(bytes.subarray(0, 4).toString('ascii')).toBe('RIFF');
    expect(bytes.subarray(8, 12).toString('ascii')).toBe('WEBP');
  });

  it.each(['www.vl6.com.br', 'portal.vl6.com.br'])(
    'em %s o endereço da imagem passa direto, sem virar página',
    (host) => {
      const resposta = middleware(
        new NextRequest(`https://${host}${ARQUIVO}`, { headers: { host } }),
      );
      expect(resposta.headers.get('location')).toBeNull();
      expect(resposta.headers.get('x-middleware-rewrite')).toBeNull();
      expect(resposta.headers.get('x-middleware-next')).toBe('1');
    },
  );
});

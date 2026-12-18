import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

describe('profissões pela CBO', async () => {
  const { buscarCbo, nomeOficialCbo } = await import('./cbo');

  it('acha advogado com o código oficial', () => {
    const r = buscarCbo('advogado');
    expect(r[0]?.termo).toBe('Advogado');
    expect(r[0]?.codigo).toBe('2410-05');
  });

  it('busca sem acento e por sinônimo', () => {
    const r = buscarCbo('engenheiro agronomo');
    expect(r.some((i) => i.termo.toLowerCase().includes('agrônomo'))).toBe(true);
  });

  it('nome oficial pelo código', () => {
    expect(nomeOficialCbo('2410-05')).toBe('Advogado');
    expect(nomeOficialCbo(null)).toBeNull();
  });

  it('consulta curta não devolve nada', () => {
    expect(buscarCbo('a')).toEqual([]);
  });
});

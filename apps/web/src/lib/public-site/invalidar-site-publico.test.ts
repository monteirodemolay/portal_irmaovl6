import { describe, expect, it, vi } from 'vitest';

const revalidateTag = vi.hoisted(() => vi.fn());
vi.mock('next/cache', () => ({ revalidateTag }));

import { invalidarSitePublico, PUBLIC_HOME_CACHE_TAG } from './invalidar-site-publico';

describe('invalidarSitePublico', () => {
  it('vence a etiqueta do cache público', () => {
    invalidarSitePublico();
    expect(revalidateTag).toHaveBeenCalledWith(PUBLIC_HOME_CACHE_TAG);
    expect(PUBLIC_HOME_CACHE_TAG).toBe('public-home');
  });

  it('nunca derruba a ação que publicou', () => {
    revalidateTag.mockImplementationOnce(() => {
      throw new Error('fora de requisição');
    });
    expect(() => invalidarSitePublico()).not.toThrow();
  });
});

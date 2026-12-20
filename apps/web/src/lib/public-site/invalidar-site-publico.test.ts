import { beforeEach, describe, expect, it, vi } from 'vitest';

const revalidateTag = vi.hoisted(() => vi.fn());
vi.mock('next/cache', () => ({ revalidateTag }));

import {
  invalidarAcervoDoPortal,
  invalidarNoticiasDoPortal,
  invalidarSitePublico,
  PUBLIC_HOME_CACHE_TAG,
  TAG_ACERVO_DO_PORTAL,
  TAG_DA_PARTE,
  TAG_NOTICIAS_DO_PORTAL,
} from './invalidar-site-publico';

function tagsVencidas(): string[] {
  return revalidateTag.mock.calls.map(([tag]) => tag as string).sort();
}

describe('invalidarSitePublico', () => {
  beforeEach(() => {
    revalidateTag.mockReset();
  });

  it('sem parte vence todas as partes do Site e os caches do Irmão', () => {
    invalidarSitePublico();
    expect(tagsVencidas()).toEqual(
      [...Object.values(TAG_DA_PARTE), TAG_NOTICIAS_DO_PORTAL, TAG_ACERVO_DO_PORTAL].sort(),
    );
    expect(PUBLIC_HOME_CACHE_TAG).toBe('public-home');
  });

  it('Gestão vence só as Gestões', () => {
    invalidarSitePublico('gestoes');
    expect(tagsVencidas()).toEqual([TAG_DA_PARTE.gestoes]);
  });

  it('Notícia vence o editorial, as Notícias do Irmão e o Acervo do Irmão', () => {
    invalidarSitePublico('editorial');
    expect(tagsVencidas()).toEqual(
      [TAG_DA_PARTE.editorial, TAG_NOTICIAS_DO_PORTAL, TAG_ACERVO_DO_PORTAL].sort(),
    );
  });

  it('agenda vence a agenda e o Acervo do Irmão, não as Notícias', () => {
    invalidarSitePublico('agenda');
    expect(tagsVencidas()).toEqual([TAG_DA_PARTE.agenda, TAG_ACERVO_DO_PORTAL].sort());
  });

  it('vence os caches do Irmão sozinhos', () => {
    invalidarNoticiasDoPortal();
    invalidarAcervoDoPortal();
    expect(tagsVencidas()).toEqual([TAG_ACERVO_DO_PORTAL, TAG_NOTICIAS_DO_PORTAL].sort());
  });

  it('nunca derruba a ação que publicou', () => {
    revalidateTag.mockImplementation(() => {
      throw new Error('fora de requisição');
    });
    let falhou = false;
    try {
      invalidarSitePublico();
      invalidarNoticiasDoPortal();
      invalidarAcervoDoPortal();
    } catch {
      falhou = true;
    }
    expect(falhou).toBe(false);
  });
});

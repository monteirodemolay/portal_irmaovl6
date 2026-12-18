import { describe, expect, it, vi } from 'vitest';

vi.mock('@vl6/infra', () => ({
  createMediaStorage: vi.fn(),
  getAdminFirestore: vi.fn(),
  wixFileIdFromStaticUrl: (url: string) => {
    const match = /^https:\/\/static\.wixstatic\.com\/media\/([^/]+)/.exec(url);
    return match?.[1] ?? null;
  },
}));

import { apagarFotoPerfilAnterior } from './member-photo-upload';

const ANTERIOR = 'https://static.wixstatic.com/media/fda302_antiga~mv2.jpg';
const NOVA = 'https://static.wixstatic.com/media/fda302_nova~mv2.jpg';

function storage(naPasta: boolean) {
  return {
    wixFileIsInFolder: vi.fn().mockResolvedValue(naPasta),
    delete: vi.fn().mockResolvedValue(undefined),
  };
}

describe('apagarFotoPerfilAnterior', () => {
  it('apaga quando está na pasta do Irmão e não tem outro vínculo', async () => {
    const s = storage(true);
    const emUso = vi.fn().mockResolvedValue(false);
    const resultado = await apagarFotoPerfilAnterior(ANTERIOR, NOVA, {
      memberId: 'm1',
      nomeIrmao: 'Irmão Exemplo',
      storage: s,
      emUso,
    });
    expect(resultado).toBe('apagada');
    expect(s.wixFileIsInFolder).toHaveBeenCalledWith('fda302_antiga~mv2.jpg', [
      'Fotos de perfil',
      'Irmão Exemplo',
    ]);
    expect(emUso).toHaveBeenCalledWith('fda302_antiga~mv2.jpg', ANTERIOR, 'm1');
    expect(s.delete).toHaveBeenCalledWith('wix:fda302_antiga~mv2.jpg');
  });

  it('mantém foto fora da pasta de perfil do Irmão (ex.: Institucional)', async () => {
    const s = storage(false);
    const emUso = vi.fn().mockResolvedValue(false);
    const resultado = await apagarFotoPerfilAnterior(ANTERIOR, NOVA, {
      memberId: 'm1',
      nomeIrmao: 'Irmão Exemplo',
      storage: s,
      emUso,
    });
    expect(resultado).toBe('mantida');
    expect(emUso).not.toHaveBeenCalled();
    expect(s.delete).not.toHaveBeenCalled();
  });

  it('mantém foto usada por outro registro', async () => {
    const s = storage(true);
    const resultado = await apagarFotoPerfilAnterior(ANTERIOR, NOVA, {
      memberId: 'm1',
      nomeIrmao: 'Irmão Exemplo',
      storage: s,
      emUso: vi.fn().mockResolvedValue(true),
    });
    expect(resultado).toBe('mantida');
    expect(s.delete).not.toHaveBeenCalled();
  });

  it('mantém quando a conferência falha', async () => {
    const s = { wixFileIsInFolder: vi.fn().mockRejectedValue(new Error('fora do ar')), delete: vi.fn() };
    const resultado = await apagarFotoPerfilAnterior(ANTERIOR, NOVA, {
      memberId: 'm1',
      nomeIrmao: 'Irmão Exemplo',
      storage: s,
      emUso: vi.fn().mockResolvedValue(false),
    });
    expect(resultado).toBe('mantida');
    expect(s.delete).not.toHaveBeenCalled();
  });

  it('não confere nada quando a foto não mudou, não é do Wix ou falta o nome', async () => {
    const s = storage(true);
    const base = { memberId: 'm1', storage: s, emUso: vi.fn().mockResolvedValue(false) };
    expect(await apagarFotoPerfilAnterior(ANTERIOR, ANTERIOR, { ...base, nomeIrmao: 'X' })).toBe('mantida');
    expect(await apagarFotoPerfilAnterior('https://exemplo.com/a.jpg', NOVA, { ...base, nomeIrmao: 'X' })).toBe('mantida');
    expect(await apagarFotoPerfilAnterior(ANTERIOR, NOVA, { ...base, nomeIrmao: '  ' })).toBe('mantida');
    expect(s.wixFileIsInFolder).not.toHaveBeenCalled();
  });
});

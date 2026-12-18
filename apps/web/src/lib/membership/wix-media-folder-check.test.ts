import { describe, expect, it, vi } from 'vitest';
import { PortalMediaStorage } from '@vl6/infra';

function resposta(body: unknown) {
  return new Response(JSON.stringify(body), { status: 200 });
}

function fetchFalso(parentFolderId: string) {
  return vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    if (init?.method === 'POST') throw new Error('não deveria criar nem apagar');
    if (url.includes('/files/get-file-by-id')) {
      return resposta({ file: { id: 'f1', parentFolderId } });
    }
    const parent = new URL(url).searchParams.get('parentFolderId');
    if (parent === 'media-root') {
      return resposta({ folders: [{ id: 'pasta-perfil', displayName: 'Fotos de perfil' }] });
    }
    if (parent === 'pasta-perfil') {
      return resposta({ folders: [{ id: 'pasta-irmao', displayName: 'Irmão Exemplo' }] });
    }
    return resposta({ folders: [] });
  });
}

const env = { WIX_API_KEY: 'chave-de-teste' };

describe('PortalMediaStorage.wixFileIsInFolder', () => {
  it('confirma quando o arquivo está na pasta do Irmão, sem criar pasta', async () => {
    const fetchFn = fetchFalso('pasta-irmao');
    const storage = new PortalMediaStorage({ env, fetchFn: fetchFn as unknown as typeof fetch });
    await expect(storage.wixFileIsInFolder('f1', ['Fotos de perfil', 'Irmão Exemplo'])).resolves.toBe(true);
  });

  it('recusa arquivo de outra pasta', async () => {
    const fetchFn = fetchFalso('pasta-institucional');
    const storage = new PortalMediaStorage({ env, fetchFn: fetchFn as unknown as typeof fetch });
    await expect(storage.wixFileIsInFolder('f1', ['Fotos de perfil', 'Irmão Exemplo'])).resolves.toBe(false);
  });

  it('recusa quando a pasta não existe', async () => {
    const fetchFn = fetchFalso('pasta-irmao');
    const storage = new PortalMediaStorage({ env, fetchFn: fetchFn as unknown as typeof fetch });
    await expect(storage.wixFileIsInFolder('f1', ['Fotos de perfil', 'Outro Nome'])).resolves.toBe(false);
  });

  it('recusa sem Wix configurado', async () => {
    const storage = new PortalMediaStorage({ env: {} });
    await expect(storage.wixFileIsInFolder('f1', ['Fotos de perfil', 'X'])).resolves.toBe(false);
  });
});

import { describe, expect, it, vi } from 'vitest';
import {
  destinoFromPath,
  PortalMediaStorage,
  WixMediaStorageAdapter,
  wixFileIdFromStaticUrl,
} from '@vl6/infra';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

describe('WixMediaStorageAdapter', () => {
  it('cria só as pastas que faltam e envia o arquivo para a pasta do evento', async () => {
    const calls: Array<{ method: string; url: string; body?: string }> = [];
    const fetchFn = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      calls.push({ method, url, body: typeof init?.body === 'string' ? init.body : undefined });
      if (method === 'GET' && url.includes('parentFolderId=media-root')) {
        return jsonResponse({ folders: [{ id: 'ano-2026', displayName: '2026', state: 'OK' }] });
      }
      if (method === 'GET') return jsonResponse({ folders: [] });
      if (url.endsWith('/site-media/v1/folders')) {
        const body = JSON.parse(String(init?.body)) as { displayName: string };
        return jsonResponse({ folder: { id: `id:${body.displayName}` } });
      }
      if (url.endsWith('/generate-upload-url')) {
        return jsonResponse({ uploadUrl: 'https://upload.wixmp.com/upload/abc' });
      }
      if (url.startsWith('https://upload.wixmp.com/')) {
        return jsonResponse({
          file: { id: 'fda302_x~mv2.jpg', url: 'https://static.wixstatic.com/media/fda302_x~mv2.jpg' },
        });
      }
      throw new Error(`inesperado: ${method} ${url}`);
    });

    const adapter = new WixMediaStorageAdapter(
      { apiKey: 'chave', siteId: 'site' },
      fetchFn as unknown as typeof fetch,
    );
    const result = await adapter.upload({
      path: 'tenants/t/archive/foto.jpg',
      buffer: Buffer.from('abc'),
      contentType: 'image/jpeg',
      destino: {
        tipo: 'evento',
        data: new Date('2026-12-11T21:00:00-03:00'),
        titulo: 'Confraternização 2026',
      },
    });

    expect(result).toEqual({
      url: 'https://static.wixstatic.com/media/fda302_x~mv2.jpg',
      sizeBytes: 3,
      storageKey: 'wix:fda302_x~mv2.jpg',
      provider: 'wix_media',
    });
    const created = calls
      .filter((call) => call.method === 'POST' && call.url.endsWith('/site-media/v1/folders'))
      .map((call) => JSON.parse(call.body!) as { displayName: string; parentFolderId: string });
    expect(created).toEqual([
      { displayName: '12 - Dezembro', parentFolderId: 'ano-2026' },
      { displayName: '2026-12-11 Confraternização 2026', parentFolderId: 'id:12 - Dezembro' },
    ]);
    const uploadRequest = calls.find((call) => call.url.endsWith('/generate-upload-url'));
    expect(JSON.parse(uploadRequest!.body!)).toMatchObject({
      parentFolderId: 'id:2026-12-11 Confraternização 2026',
      private: false,
    });
  });

  it('apaga arquivo do Wix mandando para a lixeira, sem exclusão permanente', async () => {
    const fetchFn = vi.fn(async () => jsonResponse({}));
    const storage = new PortalMediaStorage({
      env: { WIX_API_KEY: 'chave' },
      fetchFn: fetchFn as unknown as typeof fetch,
    });
    await storage.delete('wix:arquivo-1');
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://www.wixapis.com/site-media/v1/bulk/files/delete');
    expect(JSON.parse(String(init.body))).toEqual({ fileIds: ['arquivo-1'] });
  });
});

describe('wixFileIdFromStaticUrl', () => {
  it('reconhece foto que já está no Wix', () => {
    expect(
      wixFileIdFromStaticUrl(
        'https://static.wixstatic.com/media/fda302_abc~mv2.jpg/v1/fill/w_740,h_987/foto.jpg',
      ),
    ).toBe('fda302_abc~mv2.jpg');
    expect(wixFileIdFromStaticUrl('https://exemplo.com/media/x.jpg')).toBeNull();
  });
});

describe('destinoFromPath', () => {
  it('manda dados pessoais para a pasta restrita', () => {
    expect(destinoFromPath('tenants/t/members/m1/foto-1.jpg')).toEqual({
      tipo: 'restrito',
      categoria: 'Fotos de Irmãos',
    });
    expect(destinoFromPath('tenants/t/members/m1/situacao/a.pdf')).toEqual({
      tipo: 'restrito',
      categoria: 'Anexos de situação',
    });
    expect(destinoFromPath('tenants/t/members/m1/negocios/b/logo.png')).toEqual({
      tipo: 'institucional',
      categoria: 'Guia de negócios',
    });
  });
});

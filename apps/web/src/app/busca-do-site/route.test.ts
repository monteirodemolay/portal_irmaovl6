import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const estado = vi.hoisted(() => ({
  session: null as unknown,
  searchDirectory: vi.fn(),
  listEventsInRange: vi.fn(),
  acervo: vi.fn(),
  noticias: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/auth/get-current-session', () => ({
  getCurrentSession: async () => estado.session,
}));
vi.mock('@/lib/tenant/get-current-tenant', () => ({
  getCurrentTenant: async () => ({ tenant: { id: 'loja' } }),
}));
vi.mock('@/lib/content/noticias-publicadas', () => ({ listarNoticiasPublicadas: estado.noticias }));
vi.mock('@/modules/archive/lib/search-archive', () => ({
  loadArchiveSearchResults: estado.acervo,
}));
vi.mock('@vl6/infra', () => ({
  createServerContainer: () => ({
    useCases: {
      searchDirectory: { execute: estado.searchDirectory },
      listEventsInRange: { execute: estado.listEventsInRange },
    },
  }),
}));

import { GET } from './route';

const noticia = (extra: object) => ({
  id: 'n',
  slug: 'templo',
  titulo: 'Templo recebe placa',
  subtitulo: null,
  conteudoHtml: 'segredo da versão completa',
  categoria: 'Notícias',
  publicado: true,
  deletedAt: null,
  dataPublicacao: new Date('2026-11-23T15:00:00Z'),
  ...extra,
});

let loja = 0;
function sessao(permissoes: string[], chave = 'membro') {
  // Uma Loja por teste: as listas guardadas não passam de um para outro.
  const tenantId = `loja-${++loja}`;
  return {
    user: { id: 'u' },
    role: { chave, sistemico: true, permissoes },
    authContext: { uid: 'u', tenantId, permissions: permissoes, permissoes },
  };
}

async function buscar(q: string) {
  const res = await GET(new NextRequest(`https://x.test/busca-do-site?q=${encodeURIComponent(q)}`));
  return { res, corpo: await res.json() };
}

beforeEach(() => {
  vi.clearAllMocks();
  estado.session = null;
  estado.noticias.mockResolvedValue([
    noticia({}),
    noticia({ id: 'r', slug: 'interna', titulo: 'Templo, aviso interno', categoria: 'Só Irmãos' }),
  ]);
  estado.acervo.mockResolvedValue([]);
  estado.listEventsInRange.mockResolvedValue([]);
  estado.searchDirectory.mockResolvedValue({
    ok: true,
    value: { items: [], searchSuggestions: [] },
  });
});

describe('GET /busca-do-site', () => {
  it('sem login devolve só notícia pública e não abre nada do Portal', async () => {
    const { res, corpo } = await buscar('templo');
    expect(corpo.grupos).toEqual([
      {
        titulo: 'Notícias',
        itens: [
          { href: '/inicio/noticias/templo', titulo: 'Templo recebe placa', detalhe: '23/11/2026' },
        ],
      },
    ]);
    expect(res.headers.get('Cache-Control')).toContain('no-store');
    expect(estado.searchDirectory).not.toHaveBeenCalled();
    expect(estado.listEventsInRange).not.toHaveBeenCalled();
    expect(estado.acervo).not.toHaveBeenCalled();
  });

  it('não acha pelo corpo da matéria, que pode ser a versão completa', async () => {
    expect((await buscar('segredo')).corpo.grupos).toEqual([]);
  });

  it('termo curto não lê nada', async () => {
    await buscar('te');
    expect(estado.noticias).not.toHaveBeenCalled();
  });

  it('com login respeita a permissão de cada fonte', async () => {
    estado.session = sessao([]);
    const { corpo } = await buscar('templo');
    expect(estado.searchDirectory).not.toHaveBeenCalled();
    expect(estado.listEventsInRange).not.toHaveBeenCalled();
    expect(corpo.grupos[0].itens).toHaveLength(2);
  });

  it('com permissão acha Irmão e lê o Diretório uma vez só', async () => {
    estado.session = sessao(['memberDirectory:read']);
    estado.searchDirectory.mockResolvedValue({
      ok: true,
      value: {
        items: [
          {
            memberId: 'm1',
            nomeCompleto: 'Fulano de Exemplo',
            situacao: 'ativo',
            cargoAtual: null,
          },
        ],
        searchSuggestions: [
          { label: '', href: '/irmaos/m1', text: 'Fulano de Exemplo Engenheiro' },
        ],
      },
    });
    expect((await buscar('fulano')).corpo.grupos[0].itens[0].href).toBe('/portal/comunidade/m1');
    expect((await buscar('engenheiro')).corpo.grupos[0].titulo).toBe('Irmãos');
    expect(estado.searchDirectory).toHaveBeenCalledTimes(1);
  });

  it('Irmão comum não recebe telas da Gestão', async () => {
    estado.session = sessao(['news:read', 'event:read', 'announcement:read']);
    const { corpo } = await buscar('publicações');
    expect(corpo.grupos.map((g: { titulo: string }) => g.titulo)).not.toContain('Gestão');
  });

  it('fonte que falha não derruba a busca, só avisa', async () => {
    estado.session = sessao([]);
    estado.acervo.mockRejectedValue(new Error('cota'));
    const { corpo } = await buscar('templo');
    expect(corpo.incompleto).toBe(true);
    expect(corpo.grupos).toHaveLength(1);
  });
});

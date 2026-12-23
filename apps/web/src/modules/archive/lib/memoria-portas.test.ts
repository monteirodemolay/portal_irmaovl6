import { describe, expect, it } from 'vitest';
import {
  fotosDaNoticia,
  agruparPorAno,
  anosDisponiveis,
  contarPorCategoria,
  filtrarAlbuns,
  filtrarDocumentos,
  formatoDoArquivo,
  lerTipoAlbum,
  montarLinhaDoTempo,
  resumoAlbum,
  type EntradaLinhaDoTempo,
  type MemoriaAlbum,
  type MemoriaDocumento,
} from './memoria-portas';

const album = (key: string, data: string, fotos: number | null, videos: number): MemoriaAlbum => ({
  key,
  href: `/x/${key}`,
  titulo: key,
  data: new Date(data),
  capa: null,
  fotos,
  videos,
});

const doc = (id: string, categoria: string, data: string, titulo = id): MemoriaDocumento => ({
  id,
  titulo,
  descricao: null,
  categoria,
  data: new Date(data),
  formato: 'PDF',
  href: `/api/files/${id}`,
  contexto: null,
});

describe('agruparPorAno', () => {
  it('agrupa do ano mais novo ao mais antigo, com itens também do mais novo', () => {
    const grupos = agruparPorAno(
      [
        album('a', '2025-03-01', 1, 0),
        album('b', '2026-01-10', 1, 0),
        album('c', '2026-11-15', 1, 0),
      ],
      (a) => a.data,
    );
    expect(grupos.map((g) => g.ano)).toEqual([2026, 2025]);
    expect(grupos[0]!.itens.map((a) => a.key)).toEqual(['c', 'b']);
  });
});

describe('álbuns', () => {
  const lista = [
    album('so-foto', '2026-01-01', 10, 0),
    album('com-video', '2026-01-02', 3, 1),
    album('antigo', '2020-01-01', null, 0),
  ];
  it('lê o tipo do endereço com Todos como padrão', () => {
    expect(lerTipoAlbum('videos')).toBe('videos');
    expect(lerTipoAlbum('qualquer')).toBe('todos');
    expect(lerTipoAlbum(undefined)).toBe('todos');
  });
  it('filtra só vídeos e só fotos', () => {
    expect(filtrarAlbuns(lista, 'videos').map((a) => a.key)).toEqual(['com-video']);
    expect(filtrarAlbuns(lista, 'fotos').map((a) => a.key)).toEqual([
      'so-foto',
      'com-video',
      'antigo',
    ]);
    expect(filtrarAlbuns(lista, 'todos')).toHaveLength(3);
  });
  it('resume as contagens em português', () => {
    expect(resumoAlbum({ fotos: 1, videos: 0 })).toBe('1 foto');
    expect(resumoAlbum({ fotos: 52, videos: 1 })).toBe('1 vídeo · 52 fotos');
    expect(resumoAlbum({ fotos: null, videos: 0 })).toBe('álbum');
  });
});

describe('documentos', () => {
  const lista = [
    doc('1', 'Atas', '2026-10-28', 'Ata da Sessão Ordinária'),
    doc('2', 'Balaústres', '2026-10-18'),
    doc('3', 'Atas', '2025-05-14'),
  ];
  it('filtra por tipo, ano e texto sem acento', () => {
    expect(filtrarDocumentos(lista, { categoria: 'Atas' }).map((d) => d.id)).toEqual(['1', '3']);
    expect(filtrarDocumentos(lista, { ano: 2026 }).map((d) => d.id)).toEqual(['1', '2']);
    expect(filtrarDocumentos(lista, { termo: 'sessao ORDINÁRIA' }).map((d) => d.id)).toEqual(['1']);
  });
  it('conta por tipo em ordem alfabética', () => {
    expect(contarPorCategoria(lista)).toEqual([
      ['Atas', 2],
      ['Balaústres', 1],
    ]);
  });
  it('lista os anos sem repetir, do mais novo', () => {
    expect(anosDisponiveis(lista.map((d) => d.data))).toEqual([2026, 2025]);
  });
  it('dá o selo do formato pelo tipo ou pelo mimeType', () => {
    expect(formatoDoArquivo('pdf')).toBe('PDF');
    expect(formatoDoArquivo('application/pdf')).toBe('PDF');
    expect(formatoDoArquivo('image/jpeg')).toBe('IMG');
    expect(formatoDoArquivo('word')).toBe('DOC');
    expect(formatoDoArquivo('application/zip')).toBe('ARQ');
  });
});

describe('linha do tempo', () => {
  const entradas: EntradaLinhaDoTempo[] = [
    {
      key: 'g',
      tipo: 'gestao',
      data: new Date('2026-06-20'),
      titulo: 'Gestão 2026-2027',
      detalhe: '',
      href: null,
    },
    {
      key: 'e1',
      tipo: 'evento',
      data: new Date('2026-11-15'),
      titulo: 'Almoço',
      detalhe: '',
      href: null,
    },
    {
      key: 'e2',
      tipo: 'evento',
      data: new Date('2025-12-13'),
      titulo: 'Festa',
      detalhe: '',
      href: null,
    },
  ];
  it('mistura gestões e eventos por ano', () => {
    const grupos = montarLinhaDoTempo(entradas, false);
    expect(grupos.map((g) => g.ano)).toEqual([2026, 2025]);
    expect(grupos[0]!.itens.map((e) => e.key)).toEqual(['e1', 'g']);
  });
  it('mostra só as gestões quando pedido', () => {
    const grupos = montarLinhaDoTempo(entradas, true);
    expect(grupos).toHaveLength(1);
    expect(grupos[0]!.itens.map((e) => e.key)).toEqual(['g']);
  });
});

describe('fotosDaNoticia', () => {
  it('lê as fotos https na ordem, sem repetir e sem http', () => {
    const html =
      '<p>texto</p><img src="https://a.com/1.jpg"><figure><img alt="x" src=\'https://a.com/2.jpg?w=1&amp;h=2\'></figure>' +
      '<img src="https://a.com/1.jpg"><img src="http://inseguro.com/3.jpg"><img src="/relativa.jpg">';
    expect(fotosDaNoticia(html)).toEqual(['https://a.com/1.jpg', 'https://a.com/2.jpg?w=1&h=2']);
  });

  it('junta as variantes do Wix e pede a foto em tamanho bom', () => {
    const html =
      '<img src="https://static.wixstatic.com/media/abc~mv2.jpg/v1/fill/w_147,h_98,blur_2/abc~mv2.jpg">' +
      '<img src="https://static.wixstatic.com/media/abc~mv2.jpg/v1/fit/w_980,h_653/abc~mv2.jpg">';
    expect(fotosDaNoticia(html)).toEqual([
      'https://static.wixstatic.com/media/abc~mv2.jpg/v1/fit/w_1600,h_1600,q_85,enc_auto/abc~mv2.jpg',
    ]);
  });
});

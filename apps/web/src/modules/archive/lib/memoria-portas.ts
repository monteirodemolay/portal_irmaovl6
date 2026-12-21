// Memória da Loja em portas (fase 2, aprovada por Luís em 21/12/2026):
// funções puras de agrupamento e filtro usadas pelas páginas novas de
// Fotos e vídeos, Documentos, Linha do Tempo e Gestões. Nada aqui lê o
// banco; quem carrega os dados é memoria-loaders.ts.

export const MEMORIA_BASE = '/admin/novo/teste-irmao/memoria';

export interface GrupoPorAno<T> {
  ano: number;
  itens: T[];
}

/** Agrupa por ano, do mais novo ao mais antigo, e ordena cada ano também do mais novo. */
export function agruparPorAno<T>(itens: T[], dataDe: (item: T) => Date): GrupoPorAno<T>[] {
  const porAno = new Map<number, T[]>();
  for (const item of itens) {
    const ano = new Date(dataDe(item)).getFullYear();
    const lista = porAno.get(ano) ?? [];
    lista.push(item);
    porAno.set(ano, lista);
  }
  return [...porAno.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([ano, lista]) => ({
      ano,
      itens: [...lista].sort(
        (a, b) => new Date(dataDe(b)).getTime() - new Date(dataDe(a)).getTime(),
      ),
    }));
}

export type MemoriaAlbumTipo = 'todos' | 'fotos' | 'videos';

export interface MemoriaAlbum {
  key: string;
  href: string;
  titulo: string;
  data: Date;
  capa: string | null;
  /** null quando a contagem não é conhecida (álbum antigo da Galeria). */
  fotos: number | null;
  videos: number;
}

export function lerTipoAlbum(valor: string | undefined): MemoriaAlbumTipo {
  return valor === 'fotos' || valor === 'videos' ? valor : 'todos';
}

export function filtrarAlbuns(albuns: MemoriaAlbum[], tipo: MemoriaAlbumTipo): MemoriaAlbum[] {
  if (tipo === 'videos') return albuns.filter((a) => a.videos > 0);
  if (tipo === 'fotos') return albuns.filter((a) => a.fotos === null || a.fotos > 0);
  return albuns;
}

export function resumoAlbum(album: Pick<MemoriaAlbum, 'fotos' | 'videos'>): string {
  const partes: string[] = [];
  if (album.videos > 0) partes.push(`${album.videos} ${album.videos === 1 ? 'vídeo' : 'vídeos'}`);
  if (album.fotos === null) partes.push('álbum');
  else if (album.fotos > 0) partes.push(`${album.fotos} ${album.fotos === 1 ? 'foto' : 'fotos'}`);
  return partes.join(' · ') || 'álbum';
}

/** Selo curto do formato do arquivo, pelo tipo cadastrado ou pelo mimeType. */
export function formatoDoArquivo(tipoOuMime: string): string {
  const t = tipoOuMime.toLowerCase();
  if (t === 'pdf' || t.includes('pdf')) return 'PDF';
  if (t === 'imagem' || t.startsWith('image/')) return 'IMG';
  if (t === 'video' || t.startsWith('video/')) return 'VÍDEO';
  if (t.startsWith('audio/')) return 'ÁUDIO';
  if (t === 'word' || t.includes('word') || t.includes('opendocument.text')) return 'DOC';
  if (t === 'excel' || t.includes('sheet') || t.includes('excel')) return 'PLAN';
  if (t === 'powerpoint' || t.includes('presentation') || t.includes('powerpoint')) return 'APRES';
  return 'ARQ';
}

export interface MemoriaDocumento {
  id: string;
  titulo: string;
  descricao: string | null;
  /** Nome do tipo (categoria cadastrada, ou "Evento" para o que veio da Central de Publicação). */
  categoria: string;
  data: Date;
  formato: string;
  href: string;
  contexto: string | null;
}

export function filtrarDocumentos(
  documentos: MemoriaDocumento[],
  filtro: { categoria?: string; ano?: number; termo?: string },
): MemoriaDocumento[] {
  const termo = normalizar(filtro.termo ?? '');
  return documentos.filter((doc) => {
    if (filtro.categoria && doc.categoria !== filtro.categoria) return false;
    if (filtro.ano && new Date(doc.data).getFullYear() !== filtro.ano) return false;
    if (termo) {
      const alvo = normalizar(`${doc.titulo} ${doc.descricao ?? ''} ${doc.contexto ?? ''}`);
      if (!alvo.includes(termo)) return false;
    }
    return true;
  });
}

export function contarPorCategoria(documentos: MemoriaDocumento[]): Array<[string, number]> {
  const contagem = new Map<string, number>();
  for (const doc of documentos) contagem.set(doc.categoria, (contagem.get(doc.categoria) ?? 0) + 1);
  return [...contagem.entries()].sort((a, b) => a[0].localeCompare(b[0], 'pt-BR'));
}

export function anosDisponiveis(datas: Date[]): number[] {
  return [...new Set(datas.map((d) => new Date(d).getFullYear()))].sort((a, b) => b - a);
}

export interface EntradaLinhaDoTempo {
  key: string;
  tipo: 'gestao' | 'evento';
  data: Date;
  titulo: string;
  detalhe: string;
  href: string | null;
  /** Só para gestões: nome do Venerável Mestre, quando cadastrado. */
  veneravel?: string | null;
}

export function montarLinhaDoTempo(
  entradas: EntradaLinhaDoTempo[],
  somenteGestoes: boolean,
): GrupoPorAno<EntradaLinhaDoTempo>[] {
  const lista = somenteGestoes ? entradas.filter((e) => e.tipo === 'gestao') : entradas;
  return agruparPorAno(lista, (e) => e.data);
}

function normalizar(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

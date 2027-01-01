import { normalizeForSearch } from '@vl6/shared';
import { PORTAL_INICIO, type ItemPortal } from './portal-menu';
import { PUBLIC_MENU } from './public-menu-itens';
import type { SiteSessao } from './site-session';

/**
 * Busca única do topo (Luís, 28/12/2026): a lupa ao lado do Menu acha
 * páginas, notícias e, com login, o que o Irmão já pode ver no Portal.
 * Aqui ficam só as regras puras; as leituras estão em `busca-fontes.ts`.
 */
export interface ResultadoBusca {
  href: string;
  titulo: string;
  detalhe?: string | null;
}

export interface GrupoBusca {
  titulo: string;
  itens: ResultadoBusca[];
}

export interface RespostaBusca {
  grupos: GrupoBusca[];
  /** Fontes que falharam: a tela avisa que a lista pode estar incompleta. */
  incompleto: boolean;
}

/** Abaixo disso só as páginas do menu respondem, sem ir ao servidor. */
export const MINIMO_PARA_BUSCAR = 3;
export const POR_GRUPO = 5;

/** Endereço fora de /api para o middleware identificar a Loja também no www. */
export const BUSCA_PATH = '/busca-do-site';

/** Palavras do termo, sem acento nem pontuação. */
export function palavrasDoTermo(termo: string): string[] {
  return termo
    .split(/[\s\-_/.,;:]+/)
    .map(normalizeForSearch)
    .filter(Boolean);
}

/** Todas as palavras do termo precisam aparecer no texto. */
export function combina(texto: string, termo: string): boolean {
  const palavras = palavrasDoTermo(termo);
  if (palavras.length === 0) return false;
  const alvo = normalizeForSearch(texto);
  return palavras.every((palavra) => alvo.includes(palavra));
}

/** Quem combina no título vem antes de quem só combina no texto. */
export function filtrar<T>(
  itens: T[],
  termo: string,
  titulo: (item: T) => string,
  texto: (item: T) => string = () => '',
  limite = POR_GRUPO,
): T[] {
  const noTitulo: T[] = [];
  const noTexto: T[] = [];
  for (const item of itens) {
    if (combina(titulo(item), termo)) noTitulo.push(item);
    else if (combina(`${titulo(item)} ${texto(item)}`, termo)) noTexto.push(item);
  }
  return [...noTitulo, ...noTexto].slice(0, limite);
}

/** Páginas do próprio menu, achadas na hora, sem servidor. */
export function buscarPaginas(sessao: SiteSessao | null, termo: string): GrupoBusca[] {
  const grupo = (titulo: string, itens: ItemPortal[]): GrupoBusca => ({
    titulo,
    itens: filtrar(
      itens,
      termo,
      (item) => item.titulo,
      (item) => item.sub,
    ).map((item) => ({ href: item.href, titulo: item.titulo, detalhe: item.sub })),
  });
  const site = PUBLIC_MENU.map((item) => ({ href: item.href, titulo: item.label, sub: item.sub }));
  const portal = sessao?.liberado
    ? [
        PORTAL_INICIO,
        // O nome do módulo também acha o que há dentro dele.
        ...sessao.modulos.flatMap((m) =>
          m.itens.map((i) =>
            i.titulo === m.titulo ? i : { ...i, sub: `${m.titulo} · ${i.sub}` },
          ),
        ),
      ]
    : [];
  return [
    grupo('Páginas', site),
    grupo('Portal do Irmão', portal),
    grupo(sessao?.plataforma ? 'Plataforma' : 'Gestão', sessao?.gestao ?? []),
  ].filter((g) => g.itens.length > 0);
}

/**
 * Junta as páginas achadas na hora com o que veio do servidor: grupos de
 * mesmo nome viram um só e nenhum endereço aparece duas vezes.
 */
export function juntarGrupos(locais: GrupoBusca[], remotos: GrupoBusca[]): GrupoBusca[] {
  const vistos = new Set<string>();
  const saida = new Map<string, GrupoBusca>();
  for (const grupo of [...locais, ...remotos]) {
    for (const item of grupo.itens) {
      if (vistos.has(item.href)) continue;
      vistos.add(item.href);
      const atual = saida.get(grupo.titulo) ?? { titulo: grupo.titulo, itens: [] };
      atual.itens.push(item);
      saida.set(grupo.titulo, atual);
    }
  }
  return [...saida.values()];
}

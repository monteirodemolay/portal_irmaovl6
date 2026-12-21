// Constelação refeita (fase 3, aprovada por Luís em 21/12/2026): grafo
// das ligações da Loja. Funções puras, sem banco: quem monta os nós e as
// arestas é load-grafo-constelacao.ts, já filtrado pelo que a sessão pode
// ver. Aqui ficam o agrupamento das ligações de um nó e o caminho mais
// curto entre dois nós.

export type TipoNo = 'member' | 'familyPerson' | 'gestao' | 'evento';
export type TipoLigacao = 'familia' | 'padrinhos' | 'gestoes' | 'cerimonias';

export const TIPOS_LIGACAO: TipoLigacao[] = ['familia', 'padrinhos', 'gestoes', 'cerimonias'];

export const ROTULO_TIPO_LIGACAO: Record<TipoLigacao, string> = {
  familia: 'Família',
  padrinhos: 'Padrinhos e afilhados',
  gestoes: 'Gestões e cargos',
  cerimonias: 'Cerimônias e eventos',
};

export interface NoConstelacao {
  key: string;
  tipo: TipoNo;
  id: string;
  nome: string;
  detalhe: string | null;
  fotoUrl: string | null;
}

export interface ArestaConstelacao {
  de: string;
  para: string;
  tipo: TipoLigacao;
  /** Como `para` aparece visto de `de` ("Pai", "Afilhado maçônico", "Venerável Mestre"). */
  rotuloParaDe: string;
  /** Como `de` aparece visto de `para`. */
  rotuloDeDePara: string;
}

export interface GrafoConstelacao {
  nos: Map<string, NoConstelacao>;
  arestas: ArestaConstelacao[];
}

export function chaveNo(tipo: TipoNo, id: string): string {
  return `${tipo}:${id}`;
}

export function lerChaveNo(valor: string | undefined | null): { tipo: TipoNo; id: string } | null {
  if (!valor) return null;
  const i = valor.indexOf(':');
  if (i <= 0) return null;
  const tipo = valor.slice(0, i) as TipoNo;
  const id = valor.slice(i + 1);
  if (!id || !['member', 'familyPerson', 'gestao', 'evento'].includes(tipo)) return null;
  return { tipo, id };
}

export interface Ligacao {
  no: NoConstelacao;
  tipo: TipoLigacao;
  rotulo: string;
}

export interface GrupoDeLigacoes {
  tipo: TipoLigacao;
  rotulo: string;
  ligacoes: Ligacao[];
}

/** Ligações de um nó, agrupadas por tipo na ordem fixa, cada grupo em ordem alfabética. */
export function ligacoesDe(
  grafo: GrafoConstelacao,
  key: string,
  somente?: TipoLigacao | null,
): GrupoDeLigacoes[] {
  const porTipo = new Map<TipoLigacao, Ligacao[]>();
  const vistos = new Set<string>();
  for (const a of grafo.arestas) {
    if (somente && a.tipo !== somente) continue;
    let outro: string | null = null;
    let rotulo = '';
    if (a.de === key) {
      outro = a.para;
      rotulo = a.rotuloParaDe;
    } else if (a.para === key) {
      outro = a.de;
      rotulo = a.rotuloDeDePara;
    }
    if (!outro) continue;
    const no = grafo.nos.get(outro);
    if (!no) continue;
    const marca = `${a.tipo}|${outro}|${rotulo}`;
    if (vistos.has(marca)) continue;
    vistos.add(marca);
    const lista = porTipo.get(a.tipo) ?? [];
    lista.push({ no, tipo: a.tipo, rotulo });
    porTipo.set(a.tipo, lista);
  }
  return TIPOS_LIGACAO.filter((t) => porTipo.has(t)).map((tipo) => ({
    tipo,
    rotulo: ROTULO_TIPO_LIGACAO[tipo],
    ligacoes: [...porTipo.get(tipo)!].sort((x, y) => x.no.nome.localeCompare(y.no.nome, 'pt-BR')),
  }));
}

export interface PassoDoCaminho {
  de: NoConstelacao;
  para: NoConstelacao;
  tipo: TipoLigacao;
  /** Como `para` aparece visto de `de`. */
  rotulo: string;
}

/**
 * Caminho mais curto (busca em largura) entre dois nós. Devolve os passos
 * em ordem, [] quando é o mesmo nó, e null quando não há caminho.
 */
export function caminhoMaisCurto(
  grafo: GrafoConstelacao,
  origem: string,
  destino: string,
): PassoDoCaminho[] | null {
  if (!grafo.nos.has(origem) || !grafo.nos.has(destino)) return null;
  if (origem === destino) return [];
  const adj = new Map<string, Array<{ outro: string; tipo: TipoLigacao; rotulo: string }>>();
  const add = (a: string, b: string, tipo: TipoLigacao, rotulo: string) => {
    const lista = adj.get(a) ?? [];
    lista.push({ outro: b, tipo, rotulo });
    adj.set(a, lista);
  };
  for (const a of grafo.arestas) {
    add(a.de, a.para, a.tipo, a.rotuloParaDe);
    add(a.para, a.de, a.tipo, a.rotuloDeDePara);
  }
  const anterior = new Map<string, { de: string; tipo: TipoLigacao; rotulo: string }>();
  const fila = [origem];
  const visto = new Set([origem]);
  while (fila.length > 0) {
    const atual = fila.shift()!;
    if (atual === destino) break;
    for (const v of adj.get(atual) ?? []) {
      if (visto.has(v.outro) || !grafo.nos.has(v.outro)) continue;
      visto.add(v.outro);
      anterior.set(v.outro, { de: atual, tipo: v.tipo, rotulo: v.rotulo });
      fila.push(v.outro);
    }
  }
  if (!anterior.has(destino)) return null;
  const passos: PassoDoCaminho[] = [];
  let atual = destino;
  while (atual !== origem) {
    const p = anterior.get(atual)!;
    passos.unshift({
      de: grafo.nos.get(p.de)!,
      para: grafo.nos.get(atual)!,
      tipo: p.tipo,
      rotulo: p.rotulo,
    });
    atual = p.de;
  }
  return passos;
}

/** Busca de nós de pessoas por nome, sem acento, os Irmãos primeiro. */
export function buscarPessoas(
  grafo: GrafoConstelacao,
  termo: string,
  limite = 12,
): NoConstelacao[] {
  const t = normalizar(termo);
  if (!t) return [];
  return [...grafo.nos.values()]
    .filter(
      (n) => (n.tipo === 'member' || n.tipo === 'familyPerson') && normalizar(n.nome).includes(t),
    )
    .sort((a, b) =>
      a.tipo === b.tipo ? a.nome.localeCompare(b.nome, 'pt-BR') : a.tipo === 'member' ? -1 : 1,
    )
    .slice(0, limite);
}

/** Primeira letra maiúscula, para rótulos que chegam em minúsculas. */
export function maiuscula(texto: string): string {
  return texto ? texto[0]!.toUpperCase() + texto.slice(1) : texto;
}

/** Trilha de navegação: acrescenta a chave, sem repetir, com no máximo `max` passos. */
export function proximaTrilha(trilha: string[], nova: string, max = 5): string[] {
  const i = trilha.indexOf(nova);
  const base = i >= 0 ? trilha.slice(0, i) : trilha;
  return [...base, nova].slice(-max);
}

function normalizar(valor: string): string {
  return valor
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

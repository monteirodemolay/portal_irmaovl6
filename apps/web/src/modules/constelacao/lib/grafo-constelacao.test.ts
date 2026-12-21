import { describe, expect, it } from 'vitest';
import {
  buscarPessoas,
  caminhoMaisCurto,
  chaveNo,
  lerChaveNo,
  ligacoesDe,
  maiuscula,
  proximaTrilha,
  type GrafoConstelacao,
  type NoConstelacao,
} from './grafo-constelacao';

const no = (tipo: NoConstelacao['tipo'], id: string, nome: string): NoConstelacao => ({
  key: chaveNo(tipo, id),
  tipo,
  id,
  nome,
  detalhe: null,
  fotoUrl: null,
});

function grafo(): GrafoConstelacao {
  const nos = [
    no('member', 'luis', 'Luís'),
    no('member', 'paulo', 'Paulo Mendes'),
    no('member', 'carlos', 'Carlos Andrade'),
    no('member', 'eduardo', 'Eduardo Martins'),
    no('member', 'sozinho', 'Ângelo Só'),
    no('familyPerson', 'pedro', 'Pedro'),
    no('gestao', 'g18', 'Gestão 2018-2019'),
  ];
  return {
    nos: new Map(nos.map((n) => [n.key, n])),
    arestas: [
      {
        de: 'member:paulo',
        para: 'member:luis',
        tipo: 'padrinhos',
        rotuloParaDe: 'Afilhado maçônico',
        rotuloDeDePara: 'Padrinho maçônico',
      },
      {
        de: 'member:paulo',
        para: 'gestao:g18',
        tipo: 'gestoes',
        rotuloParaDe: 'Gestão 2018-2019 · Orador',
        rotuloDeDePara: 'Orador',
      },
      {
        de: 'member:carlos',
        para: 'gestao:g18',
        tipo: 'gestoes',
        rotuloParaDe: 'Gestão 2018-2019 · 1º Vigilante',
        rotuloDeDePara: '1º Vigilante',
      },
      {
        de: 'member:eduardo',
        para: 'member:carlos',
        tipo: 'familia',
        rotuloParaDe: 'Genro',
        rotuloDeDePara: 'Sogro',
      },
      {
        de: 'member:luis',
        para: 'familyPerson:pedro',
        tipo: 'familia',
        rotuloParaDe: 'Filho',
        rotuloDeDePara: 'Pai',
      },
    ],
  };
}

describe('chaves', () => {
  it('lê e recusa chaves', () => {
    expect(lerChaveNo('member:abc')).toEqual({ tipo: 'member', id: 'abc' });
    expect(lerChaveNo('outro:abc')).toBeNull();
    expect(lerChaveNo('member:')).toBeNull();
    expect(lerChaveNo(undefined)).toBeNull();
  });
});

describe('ligacoesDe', () => {
  it('agrupa por tipo na ordem fixa, com o rótulo visto do centro', () => {
    const grupos = ligacoesDe(grafo(), 'member:luis');
    expect(grupos.map((g) => g.tipo)).toEqual(['familia', 'padrinhos']);
    expect(grupos[0]!.ligacoes[0]).toMatchObject({ rotulo: 'Filho' });
    expect(grupos[1]!.ligacoes[0]).toMatchObject({ rotulo: 'Padrinho maçônico' });
  });
  it('filtra um tipo só', () => {
    const grupos = ligacoesDe(grafo(), 'member:paulo', 'gestoes');
    expect(grupos).toHaveLength(1);
    expect(grupos[0]!.ligacoes[0]!.no.nome).toBe('Gestão 2018-2019');
  });
});

describe('caminhoMaisCurto', () => {
  it('encontra o caminho pela gestão e pela família', () => {
    const passos = caminhoMaisCurto(grafo(), 'member:luis', 'member:eduardo')!;
    expect(passos.map((p) => p.para.nome)).toEqual([
      'Paulo Mendes',
      'Gestão 2018-2019',
      'Carlos Andrade',
      'Eduardo Martins',
    ]);
    expect(passos[0]!.rotulo).toBe('Padrinho maçônico');
    expect(passos.at(-1)!.rotulo).toBe('Sogro');
  });
  it('devolve [] para o mesmo nó e null sem caminho', () => {
    expect(caminhoMaisCurto(grafo(), 'member:luis', 'member:luis')).toEqual([]);
    expect(caminhoMaisCurto(grafo(), 'member:luis', 'member:sozinho')).toBeNull();
    expect(caminhoMaisCurto(grafo(), 'member:luis', 'member:inexistente')).toBeNull();
  });
});

describe('buscarPessoas', () => {
  it('acha sem acento, Irmãos antes de parentes', () => {
    expect(buscarPessoas(grafo(), 'angelo').map((n) => n.id)).toEqual(['sozinho']);
    expect(buscarPessoas(grafo(), 'p').map((n) => n.id)).toEqual(['paulo', 'pedro']);
    expect(buscarPessoas(grafo(), '  ')).toEqual([]);
  });
});

describe('utilitários', () => {
  it('põe a primeira letra maiúscula', () => {
    expect(maiuscula('pai')).toBe('Pai');
    expect(maiuscula('')).toBe('');
  });
  it('monta a trilha sem repetir e com limite', () => {
    expect(proximaTrilha(['a', 'b'], 'c')).toEqual(['a', 'b', 'c']);
    expect(proximaTrilha(['a', 'b', 'c'], 'b')).toEqual(['a', 'b']);
    expect(proximaTrilha(['a', 'b', 'c'], 'd', 3)).toEqual(['b', 'c', 'd']);
  });
});

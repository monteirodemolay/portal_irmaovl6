import { normalizeBiographyName } from '@vl6/domain';
import { GESTAO_LEMA } from './institutional-content';

/**
 * Primeiras biografias escritas pela Loja, aprovadas por Luís em
 * 31/12/2026, só com o que ela já publicou no próprio site. Valem enquanto
 * ninguém salva a biografia do Irmão no Portal: o editor abre com estes
 * textos e, salva a biografia, o que está no Portal manda.
 */
export interface BiografiaInicial {
  abertura: string;
  lemaGestao?: string;
  /** Uma por linha, como no editor. */
  realizacoes?: string;
  cidadeNatal?: string;
  fontes: string;
  /**
   * Fatos de quem partiu, já noticiados pela Loja. Completam o cadastro onde
   * ele estiver vazio, também depois de a biografia ser salva.
   */
  fatos?: {
    nascimento: string;
    falecimento: string;
    profissao: string;
    passos: Array<{ cargo: string; quando: string; ano: number }>;
    filosofico: string;
    honrarias: string[];
    homenagens: Array<{ titulo: string; quando: string }>;
  };
}

const INICIAIS: Record<string, BiografiaInicial> = {
  'Ivan Damasceno': {
    abertura: [
      'Mineiro de Ituiutaba, médico e homem de família, o Irmão Ivan Damasceno chegou à Maçonaria em 1982 e fez da Verdadeira Luz a sua segunda casa.',
      'Ali construiu amizades, conduziu os trabalhos por duas vezes e permaneceu por mais de quatro décadas. Em 2025, recebeu da Loja o título de Benfeitor, poucos meses antes de partir.',
      'Desde novembro de 2026, quem entra no Templo encontra o seu nome.',
    ].join('\n\n'),
    cidadeNatal: 'Ituiutaba, MG',
    fontes: 'Notícias da Loja de 31/08/2026 e 16/11/2026.',
    fatos: {
      nascimento: '1942-07-27T12:00:00.000Z',
      falecimento: '2025-09-12T12:00:00.000Z',
      profissao: 'Médico',
      passos: [
        { cargo: 'Iniciação na Loja Ciência e Trabalho nº 30', quando: '1982', ano: 1982 },
        { cargo: 'Companheiro Maçom, já na Verdadeira Luz', quando: '1982', ano: 1982 },
        { cargo: 'Mestre Maçom', quando: '1983', ano: 1983 },
      ],
      filosofico: 'Grau 33 do Rito Escocês Antigo e Aceito',
      honrarias: ['Benfeitor da Loja (2025)'],
      homenagens: [
        {
          titulo: 'Templo Maçônico Ivan Damasceno',
          quando: 'Descerramento da placa, 16 de novembro de 2026',
        },
      ],
    },
  },
  'Dino Moraes de Sousa': {
    abertura: [
      'O Irmão Dino Moraes de Sousa conduz a Verdadeira Luz pela segunda vez. A primeira foi na Gestão 2020/2021.',
      'Entre um Veneralato e outro, voltou a servir como Vigilante, e tomou posse em 27 de junho de 2026, ao lado da Cunhada Celita Moraes.',
    ].join('\n\n'),
    lemaGestao: GESTAO_LEMA,
    realizacoes: [
      'Denominação do Templo Maçônico Ivan Damasceno (novembro de 2026)',
      'Dia da Corrente do Bem, na ABAS (outubro de 2026)',
    ].join('\n'),
    fontes: 'Notícias da Loja.',
  },
};

const POR_NOME = new Map(
  Object.entries(INICIAIS).map(([nome, inicial]) => [normalizeBiographyName(nome), inicial]),
);

export function biografiaInicial(nome: string): BiografiaInicial | null {
  return POR_NOME.get(normalizeBiographyName(nome)) ?? null;
}

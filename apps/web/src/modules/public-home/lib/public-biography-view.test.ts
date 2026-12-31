import { describe, expect, it } from 'vitest';
import type { PublicBiography } from '@vl6/domain';
import type { PublicGestao } from './load-public-home';
import { buildPublicBiographyViews, type PublicBiographySource } from './public-biography-view';

function gestao(nome: string, inicio: string, veneravel: string, vigente = false): PublicGestao {
  return {
    id: nome,
    slug: nome.replace('/', '-'),
    nome,
    periodoInicio: `${inicio}T12:00:00.000Z`,
    periodoFim: `${inicio}T12:00:00.000Z`,
    vigente,
    veneravelNome: veneravel,
    veneravelFotoUrl: null,
    logoUrl: null,
    veneravelInstagram: null,
    nota: null,
    diretoria: [
      { cargo: 'veneravel_mestre', cargoLabel: 'Venerável Mestre', nome: veneravel, fotoUrl: null },
      { cargo: 'primeiro_vigilante', cargoLabel: '1º Vigilante', nome: 'Fulano', fotoUrl: null },
    ],
    comissoes: [],
  };
}

function source(
  mostrar: Partial<PublicBiography['mostrar']>,
  situacao = 'ativo',
): PublicBiographySource {
  return {
    biography: {
      id: 'm1',
      tenantId: 't1',
      memberId: 'm1',
      slug: 'jose-ribamar-ferreira',
      mostrar: {
        datas: false,
        loja: false,
        maconica: false,
        vida: false,
        palavras: false,
        familia: false,
        ...mostrar,
      },
      cidadeNatal: 'Jataí, GO',
      lemaGestao: null,
      marcoGestao: 'Compra do terreno',
      realizacoes: 'Biblioteca\nCadeiras de rodas',
      servicosComunidade: null,
      obras: null,
      quemSou: 'Comerciante.',
      gestaoDeixou: null,
      palavraFutura: null,
      memoria: {
        texto: null,
        frase: null,
        autorNome: null,
        parentesco: null,
        nomesFamiliares: null,
      },
      fontes: 'Ata de 1984',
      situacaoPublicacao: 'publicado',
      publicadoEm: new Date('2026-12-20'),
      ultimaEdicaoPor: 'irmao',
      createdAt: new Date('2026-12-20'),
      updatedAt: new Date('2026-12-20'),
      createdBy: 'x',
      updatedBy: 'x',
      deletedAt: null,
      status: 'active',
      ativo: true,
    },
    member: {
      nomeCompleto: 'José Ribamar Ferreira',
      fotoUrl: null,
      situacao,
      dataNascimento: new Date('1931-02-02T12:00:00Z'),
      dataFalecimento: null,
      dataIniciacao: new Date('1968-05-01T12:00:00Z'),
      profissao: 'Comerciante',
      conjugeNome: 'Maria',
      filhos: [],
    },
    titulos: ['Mestre Instalado'],
    honrarias: [],
    formacao: null,
  };
}

describe('ficha pública do Ex-Venerável', () => {
  const gestoes = [
    gestao('1984/1985', '1984-06-01', 'José Ribamar Ferreira'),
    gestao('1991/1992', '1991-06-01', 'Jose Ribamar Ferreira'),
    gestao('2026/2027', '2026-06-01', 'Dino Moraes de Sousa', true),
  ];

  it('junta as Gestões do mesmo Irmão e deixa a vigente fora', () => {
    const views = buildPublicBiographyViews(gestoes, []);
    expect(views).toHaveLength(1);
    expect(views[0]!.gestoes.map((g) => g.nome)).toEqual(['1984/1985', '1991/1992']);
    expect(views[0]!.publicada).toBe(false);
    expect(views[0]!.decadas).toEqual(['1980', '1990']);
  });

  it('mostra o dia certo de início da Gestão, gravado à meia-noite UTC', () => {
    const item = gestao('2022/2023', '2022-06-01', 'Fernando Veríssimo');
    item.periodoInicio = '2022-06-01T00:00:00.000Z';
    item.periodoFim = '2023-05-31T00:00:00.000Z';
    const [view] = buildPublicBiographyViews([item], []);
    expect(view!.gestoes[0]!.periodo).toBe('De 01/06/2022 a 31/05/2023.');
  });

  it('mostra só os blocos ligados', () => {
    const [view] = buildPublicBiographyViews(gestoes, [source({ loja: true })]);
    expect(view!.loja?.realizacoes).toEqual(['Biblioteca', 'Cadeiras de rodas']);
    expect(view!.datas).toBeNull();
    expect(view!.vida).toBeNull();
    expect(view!.palavras).toBeNull();
    expect(view!.familia).toBeNull();
    expect(view!.fontes).toBe('Ata de 1984');
  });

  it('rascunho não aparece no site', () => {
    const rascunho = source({ loja: true, datas: true });
    rascunho.biography = { ...rascunho.biography, situacaoPublicacao: 'rascunho' };
    const [view] = buildPublicBiographyViews(gestoes, [rascunho]);
    expect(view!.publicada).toBe(false);
    expect(view!.loja).toBeNull();
    expect(view!.datas).toBeNull();
    expect(view!.fontes).toBeNull();
  });

  it('aceita as datas como texto, como volta do cache', () => {
    const fonte = source({ datas: true });
    const textual = JSON.parse(JSON.stringify(fonte)) as PublicBiographySource;
    const [view] = buildPublicBiographyViews(gestoes, [textual]);
    expect(view!.datas?.nascimento).toBe('2 de fevereiro de 1931');
    expect(view!.atualizadoEm).toBe('2026-12-20T00:00:00.000Z');
  });

  it('liga os Vigilantes às fichas deles e monta os passos na Loja', () => {
    const comLuzes = (nome: string, inicio: string, ven: string, vig: string, vigente = false) => {
      const item = gestao(nome, inicio, ven, vigente);
      item.diretoria[1]!.nome = vig;
      return item;
    };
    const views = buildPublicBiographyViews(
      [
        comLuzes('2023/2024', '2023-06-01', 'Célio de Paula', 'Fulano'),
        comLuzes('2022/2023', '2022-06-01', 'Fernando Veríssimo', 'Celio de Paula'),
        comLuzes('2026/2027', '2026-06-01', 'Fernando Veríssimo', 'Sicrano', true),
      ],
      [],
    );
    const celio = views.find((view) => view.nome === 'Célio de Paula')!;
    const fernando = views.find((view) => view.nome === 'Fernando Veríssimo')!;
    expect(fernando.gestoes[0]!.diretoria[1]).toMatchObject({
      nome: 'Celio de Paula',
      fichaSlug: celio.slug,
    });
    // O próprio Irmão não leva à ficha em que já se está.
    expect(fernando.gestoes[0]!.diretoria[0]!.fichaSlug).toBeNull();
    expect(celio.gestoes[0]!.diretoria[1]!.fichaSlug).toBeUndefined();
    expect(celio.caminho.map((p) => `${p.cargo} ${p.gestao}`)).toEqual([
      '1º Vigilante 2022/2023',
      'Venerável Mestre 2023/2024',
    ]);
    // Só o Veneralato registrado: não repete o que a Gestão já diz.
    expect(fernando.caminho).toEqual([]);
  });
});

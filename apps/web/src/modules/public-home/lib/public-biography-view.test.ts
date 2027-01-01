import { describe, expect, it } from 'vitest';
import { EMPTY_PUBLIC_BIOGRAPHY_VISIBILITY, type PublicBiography } from '@vl6/domain';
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
        ...EMPTY_PUBLIC_BIOGRAPHY_VISIBILITY,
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
      id: 'm1',
      nomeCompleto: 'José Ribamar Ferreira',
      fotoUrl: null,
      situacao,
      dataNascimento: new Date('1931-02-02T12:00:00Z'),
      dataFalecimento: null,
      dataIniciacao: new Date('1968-05-01T12:00:00Z'),
      dataElevacao: null,
      dataExaltacao: null,
      lojaIniciacao: 'Ciência e Trabalho nº 30',
      profissao: 'Comerciante',
      conjugeNome: 'Maria',
      filhos: [],
    },
    titulos: ['Mestre Instalado'],
    honrarias: [],
    filosofico: ['Grau 33, REAA'],
    formacao: ['Contabilidade, UniRV (1970)'],
    trabalho: ['Contador, Fulano Ltda'],
    lattes: 'https://lattes.cnpq.br/1',
    instituicoes: ['Rotary, Membro'],
  };
}

describe('ficha pública do Ex-Venerável', () => {
  const gestoes = [
    gestao('1984/1985', '1984-06-01', 'José Ribamar Ferreira'),
    gestao('1991/1992', '1991-06-01', 'Jose Ribamar Ferreira'),
    gestao('2026/2027', '2026-06-01', 'Dino Moraes de Sousa', true),
  ];

  it('junta as Gestões do mesmo Irmão e põe quem conduz hoje no alto', () => {
    const views = buildPublicBiographyViews(gestoes, []);
    expect(views).toHaveLength(2);
    expect(views[0]).toMatchObject({ slug: 'dino-moraes-de-sousa', gestoes: [], decadas: [] });
    expect(views[0]!.atual?.nome).toBe('2026/2027');
    expect(views[1]!.gestoes.map((g) => g.nome)).toEqual(['1984/1985', '1991/1992']);
    expect(views[1]!.publicada).toBe(false);
    expect(views[1]!.atual).toBeNull();
    expect(views[1]!.decadas).toEqual(['1980', '1990']);
  });

  it('mostra o dia certo de início da Gestão, gravado à meia-noite UTC', () => {
    const item = gestao('2022/2023', '2022-06-01', 'Fernando Veríssimo');
    item.periodoInicio = '2022-06-01T00:00:00.000Z';
    item.periodoFim = '2023-05-31T00:00:00.000Z';
    const [view] = buildPublicBiographyViews([item], []);
    expect(view!.gestoes[0]!.periodo).toBe('De 01/06/2022 a 31/05/2023.');
  });

  it('mostra só os blocos ligados', () => {
    const [, view] = buildPublicBiographyViews(gestoes, [source({ loja: true })]);
    expect(view!.loja?.realizacoes).toEqual(['Biblioteca', 'Cadeiras de rodas']);
    expect(view!.datas).toBeNull();
    expect(view!.vida).toBeNull();
    expect(view!.palavras).toBeNull();
    expect(view!.familia).toBeNull();
    expect(view!.fontes).toBe('Ata de 1984');
  });

  it('rascunho não aparece no site', () => {
    const rascunho = source({ loja: true, datas: true });
    rascunho.biography = { ...rascunho.biography!, situacaoPublicacao: 'rascunho' };
    const [, view] = buildPublicBiographyViews(gestoes, [rascunho]);
    expect(view!.publicada).toBe(false);
    expect(view!.loja).toBeNull();
    expect(view!.datas).toBeNull();
    expect(view!.fontes).toBeNull();
  });

  it('aceita as datas como texto, como volta do cache', () => {
    const fonte = source({ datas: true });
    const textual = JSON.parse(JSON.stringify(fonte)) as PublicBiographySource;
    const [, view] = buildPublicBiographyViews(gestoes, [textual]);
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

  it('abre a trajetória de quem partiu, sem familiares e sem esperar a biografia', () => {
    const fonte = { ...source({}, 'falecido'), biography: null };
    const [, view] = buildPublicBiographyViews(gestoes, [fonte]);
    expect(view).toMatchObject({
      publicada: false,
      inMemoriam: true,
      formacao: ['Contabilidade, UniRV (1970)'],
      lattes: 'https://lattes.cnpq.br/1',
      familia: null,
      memoria: null,
    });
    expect(view!.caminho.map((p) => `${p.cargo} ${p.gestao}`)).toEqual([
      'Iniciação na Loja Ciência e Trabalho nº 30 1968',
      'Venerável Mestre 1984/1985',
      'Venerável Mestre 1991/1992',
      'Grau 33, REAA Altos Graus',
    ]);
  });

  it('Irmão vivo: chave que não existia quando ele publicou fica fora', () => {
    const fonte = source({ maconica: true });
    fonte.biography!.mostrar = { maconica: true } as PublicBiography['mostrar'];
    const [, view] = buildPublicBiographyViews(gestoes, [fonte]);
    expect(view!.maconica).not.toBeNull();
    expect(view!.formacao).toEqual([]);
    expect(view!.lattes).toBeNull();
    expect(view!.instituicoes).toEqual([]);
    expect(view!.caminho.some((p) => p.gestao === 'Altos Graus')).toBe(false);
  });

  it('usa a biografia da Loja até alguém salvar a do Irmão', () => {
    const atual = [gestao('2026/2027', '2026-06-01', 'Dino Moraes de Sousa', true)];
    const [view] = buildPublicBiographyViews(atual, []);
    expect(view!.publicada).toBe(true);
    expect(view!.abertura).toHaveLength(2);
    expect(view!.loja?.realizacoes).toHaveLength(2);
    // Só o que a Loja já publicou: nada do perfil dele.
    expect(view!).toMatchObject({ datas: null, vida: null, maconica: null, familia: null });
    const rascunho = source({ loja: true });
    rascunho.member.nomeCompleto = 'Dino Moraes de Sousa';
    rascunho.biography!.situacaoPublicacao = 'rascunho';
    const [salva] = buildPublicBiographyViews(atual, [rascunho]);
    expect(salva).toMatchObject({ publicada: false, abertura: [], loja: null });
  });

  it('a notícia marcada só entra na página de quem autorizou, na Gestão dela', () => {
    const materia = (biografiaDe: string, dataPublicacao: string) => ({
      biografiaDe,
      titulo: biografiaDe,
      href: '/inicio/noticias/x',
      dataPublicacao,
    });
    const materias = [
      materia('gestao', '1984-06-01T15:00:00.000Z'),
      materia('gestao', '2001-01-01T15:00:00.000Z'),
      materia('jose-ribamar-ferreira', '2001-01-01T15:00:00.000Z'),
    ];
    const [, sem] = buildPublicBiographyViews(gestoes, [], materias);
    expect([sem!.marcos, sem!.homenagens]).toEqual([[], []]);
    const [, com] = buildPublicBiographyViews(gestoes, [source({ loja: true })], materias);
    expect(com!.marcos.map((m) => m.quando)).toEqual(['Junho de 1984']);
    expect(com!.homenagens).toHaveLength(1);
  });
});

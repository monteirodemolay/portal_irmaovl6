import { describe, expect, it } from 'vitest';
import { buscarPaginas, combina, filtrar, juntarGrupos } from './busca-site';
import { MODULOS_DO_PORTAL } from '@/lib/modulos/modulos-do-portal';
import { itensGestaoSite, modulosDoIrmao } from './portal-menu';
import type { SiteSessao } from './site-session';

const irmao: SiteSessao = {
  nome: 'Irmão de Teste',
  fotoUrl: null,
  naoLidas: 0,
  liberado: true,
  plataforma: false,
  modulos: modulosDoIrmao(() => true),
  gestao: [],
};
const titulos = (sessao: SiteSessao | null, termo: string) =>
  buscarPaginas(sessao, termo).flatMap((g) => g.itens.map((i) => i.titulo));

describe('busca do topo: comparação', () => {
  it('ignora acento, maiúscula, hífen e ordem das palavras', () => {
    expect(combina('Ex-Veneráveis', 'ex veneraveis')).toBe(true);
    expect(combina('Palavra do Venerável', 'VENERAVEL palavra')).toBe(true);
    expect(combina('Palavra do Venerável', 'venerável biblioteca')).toBe(false);
  });

  it('termo vazio ou só com pontuação não acha nada', () => {
    expect(combina('História', '  ')).toBe(false);
    expect(combina('História', '--')).toBe(false);
  });

  it('título vem antes de quem só combina no texto', () => {
    const itens = [
      { t: 'Contato', x: 'sobre o templo' },
      { t: 'Templo novo', x: '' },
    ];
    expect(
      filtrar(
        itens,
        'templo',
        (i) => i.t,
        (i) => i.x,
      ).map((i) => i.t),
    ).toEqual(['Templo novo', 'Contato']);
  });
});

describe('busca do topo: páginas por acesso', () => {
  it('sem login acha só páginas do Site', () => {
    expect(titulos(null, 'historia')).toEqual(['História']);
    expect(titulos(null, 'biblioteca')).toEqual([]);
    expect(titulos(null, 'links')).toEqual([]);
  });

  it('com login acha as áreas e os atalhos das telas antigas', () => {
    expect(titulos(irmao, 'biblioteca')).toContain('Livros e empréstimos');
    expect(titulos(irmao, 'links uteis')).toEqual(['Links úteis']);
    expect(titulos(irmao, 'meus compromissos')).toEqual(['Meus compromissos']);
  });

  it('Irmão barrado pela trava não vê páginas do Portal', () => {
    const barrado = { ...irmao, liberado: false, modulos: [] };
    expect(titulos(barrado, 'biblioteca')).toEqual([]);
  });

  it('sem permissão, o atalho não existe nem no menu nem na busca', () => {
    const hrefs = modulosDoIrmao(() => false).flatMap((m) => m.itens.map((i) => i.href));
    for (const href of ['/downloads', '/links-uteis', '/paramaconicas'])
      expect(hrefs, href).not.toContain(href);
    expect(hrefs).toContain('/agenda');
  });

  it('o menu do Irmão usa os mesmos módulos da Gestão, com Minha conta no fim', () => {
    const daGestao = MODULOS_DO_PORTAL.map((m) => m.titulo as string);
    expect(modulosDoIrmao(() => true).map((m) => m.titulo)).toEqual([
      ...daGestao.filter((titulo) => titulo !== 'Administração'),
      'Minha conta',
    ]);
  });

  it('Gestão só aparece com a porta liberada', () => {
    const modulos = [{ href: '/admin/novo/agenda', title: 'Agenda', description: 'x' }];
    expect(itensGestaoSite({ painel: false, publicar: false, modulos, publicarPalavra: false })).toEqual([]);
    expect(
      itensGestaoSite({ painel: true, publicar: true, modulos, publicarPalavra: true }).map((i) => i.titulo),
    ).toEqual(['Gestão VL6', 'Publicar', 'Agenda', 'Publicar a Palavra']);
  });
});

describe('busca do topo: junção dos grupos', () => {
  it('une grupos de mesmo nome e não repete endereço', () => {
    const item = (href: string) => ({ href, titulo: href });
    expect(
      juntarGrupos(
        [{ titulo: 'Gestão', itens: [item('/a')] }],
        [
          { titulo: 'Gestão', itens: [item('/a'), item('/b')] },
          { titulo: 'Irmãos', itens: [item('/c')] },
        ],
      ),
    ).toEqual([
      { titulo: 'Gestão', itens: [item('/a'), item('/b')] },
      { titulo: 'Irmãos', itens: [item('/c')] },
    ]);
  });
});

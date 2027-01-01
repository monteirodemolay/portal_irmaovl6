import { describe, expect, it } from 'vitest';
import { agendaPorEntidade, nomesEmFrase, selecionarParamaconicas } from './paramaconicas-publicas';

const ficha = (id: string, kind: string, situacao: string | null, mais = {}) =>
  ({
    id,
    kind,
    deletedAt: null,
    crestUrl: null,
    logoUrl: null,
    managerUserIds: ['uid-secreto'],
    paginaSite: situacao && {
      slug: id,
      titulo: id,
      chamada: 'c',
      texto: 'Um.\n\nDois.',
      instagram: 'perfil',
      situacao,
    },
    ...mais,
  }) as never;

describe('páginas das paramaçônicas no Site', () => {
  it('mostra só as publicadas, na ordem do Site', () => {
    const lista = selecionarParamaconicas([
      ficha('castelo', 'castle', 'publicado'),
      ficha('fj', 'jobs_daughters', 'publicado'),
      ficha('ff', 'female_fraternity', 'publicado'),
      ficha('dm', 'demolay', 'rascunho'),
      ficha('x', 'demolay', 'encerrado'),
      ficha('sem', 'demolay', null),
      ficha('del', 'demolay', 'publicado', { deletedAt: new Date() }),
    ]);
    expect(lista.map((e) => e.slug)).toEqual(['ff', 'fj', 'castelo']);
    expect(lista[0]!.texto).toEqual(['Um.', 'Dois.']);
    expect(lista[0]!.instagramUrl).toBe('https://www.instagram.com/perfil');
    expect(JSON.stringify(lista)).not.toContain('uid-secreto');
  });

  it('leva à página só o evento público, futuro, publicado e ligado à entidade', () => {
    const now = new Date('2027-01-01T00:00:00Z');
    const evento = (titulo: string, mais = {}) => ({
      titulo,
      descricao: null,
      local: 'Loja',
      dataInicio: new Date('2027-02-01T19:00:00Z'),
      nivelAcesso: 'publico',
      tipo: 'evento',
      agendaContext: 'paramaconica',
      paramasonicEntityId: 'dm',
      deletedAt: null,
      ...mais,
    });
    const agenda = agendaPorEntidade(
      [
        evento('aberto'),
        evento('restrito', { nivelAcesso: 'irmaos' }),
        evento('rascunho', { rascunho: true }),
        evento('fora da agenda', { exibirNaAgenda: false }),
        evento('passado', { dataInicio: new Date('2026-02-01T19:00:00Z') }),
        evento('sessao', { tipo: 'sessao' }),
        evento('da loja', { agendaContext: 'loja', paramasonicEntityId: null }),
      ] as never[],
      now,
    );
    expect(agenda.dm!.map((e) => e.titulo)).toEqual(['aberto']);
    expect(Object.keys(agenda)).toEqual(['dm']);
  });

  it('escreve os nomes em frase', () => {
    expect(nomesEmFrase(['A', 'B', 'C'])).toBe('A, B e C');
  });
});

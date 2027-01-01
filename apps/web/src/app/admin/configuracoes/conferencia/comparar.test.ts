import { describe, expect, it } from 'vitest';
import { compararDados, type DadosDaConferencia } from './comparar';

const redes = { instagram: null, facebook: null, linkedin: null };
const irmao = (extra: object) => ({
  id: 'm1',
  nomeCompleto: 'Irmão Exemplo',
  redesSociais: redes,
  filhos: [],
  conjugeDataNascimento: null,
  ...extra,
});
const perfil = (extra: object) => ({
  memberId: 'm1',
  externalLinks: {},
  historicoProfissional: [],
  ...extra,
});
function comparar(parcial: Record<string, unknown[]>) {
  return compararDados({
    irmaos: [],
    perfis: [],
    jornadas: [],
    pessoas: [],
    relacoes: [],
    integrantesDaFraternidade: [],
    albuns: [],
    arquivos: [],
    livros: [],
    itensDaMemoria: [],
    ...parcial,
  } as unknown as DadosDaConferencia);
}
const resumo = (linhas: ReturnType<typeof comparar>) =>
  linhas.map((l) => `${l.dado}: ${l.resultado}`);

describe('conferência dos dados', () => {
  it('o que já foi unido não volta a pedir decisão, e endereço incompleto não se une', () => {
    const linhas = comparar({
      irmaos: [
        irmao({
          redesSociais: { instagram: 'antigo', facebook: 'Fulano de Tal', linkedin: null },
          dadosUnificados: ['instagram'],
        }),
      ],
      perfis: [perfil({ externalLinks: { instagram: 'https://instagram.com/novo' } })],
    });
    expect(linhas.map((l) => [l.resultado, l.contato?.invalido])).toEqual([
      ['igual', undefined],
      ['unir', true],
    ]);
  });

  it('separa igual, só no antigo e diferente nos contatos', () => {
    const linhas = comparar({
      irmaos: [
        irmao({
          redesSociais: { instagram: '@exemplo', facebook: 'fb.com/antigo', linkedin: 'velho' },
          whatsapp: '(64) 99999-0000',
        }),
      ],
      perfis: [
        perfil({
          externalLinks: {
            instagram: 'https://instagram.com/exemplo',
            linkedin: 'https://linkedin.com/in/novo',
            whatsapp: '5564999990000',
          },
        }),
      ],
    });
    expect(resumo(linhas)).toEqual([
      'Instagram: igual',
      'Facebook: unir',
      'LinkedIn: decidir',
      'WhatsApp: igual',
    ]);
  });

  it('não lista o que só existe no registro que fica', () => {
    expect(
      comparar({
        irmaos: [irmao({ whatsapp: '64999990000' })],
        perfis: [perfil({ apresentacao: 'Texto' })],
      }),
    ).toEqual([]);
  });

  it('compara o grau com o lançamento visível da Secretaria', () => {
    const base = { irmaos: [irmao({ grauFilosofico: 30 })] };
    expect(resumo(comparar(base))).toEqual(['Grau filosófico: unir']);
    expect(
      resumo(comparar({ ...base, jornadas: [{ memberId: 'm1', grau: 'Grau 18', visivel: true }] })),
    ).toEqual(['Grau filosófico: decidir']);
  });

  it('acha a empresa em qualquer trabalho do perfil', () => {
    const linhas = comparar({
      irmaos: [irmao({ empresa: 'Empresa Éxemplo' })],
      perfis: [
        perfil({
          historicoProfissional: [
            { empresa: 'Outra', atual: true },
            { empresa: 'empresa exemplo', atual: false },
          ],
        }),
      ],
    });
    expect(resumo(linhas)).toEqual(['Empresa: igual']);
  });

  it('mesmo nome na Fraternidade, sem ligação, nunca se junta sozinho', () => {
    const linhas = comparar({
      irmaos: [irmao({ conjugeNome: 'Cunhada Exemplo' })],
      integrantesDaFraternidade: [
        { id: 'i1', nomeCompleto: 'cunhada exemplo', memberId: null, conjugeDeMemberId: null },
      ],
    });
    expect(linhas.map((l) => l.resultado)).toEqual(['unir', 'decidir']);
    expect(linhas[1]!.ligacao).toEqual({ integranteId: 'i1', memberId: 'm1' });
  });

  it('homônimas não oferecem ligação', () => {
    const solta = (id: string) => ({
      id,
      nomeCompleto: 'Cunhada Exemplo',
      memberId: null,
      conjugeDeMemberId: null,
    });
    const um = irmao({ conjugeNome: 'Cunhada Exemplo' });
    const ligacoes = (dados: Record<string, unknown[]>) =>
      comparar(dados).filter((l) => l.ligacao).length;
    expect(ligacoes({ irmaos: [um], integrantesDaFraternidade: [solta('i1'), solta('i2')] })).toBe(
      0,
    );
    expect(
      ligacoes({ irmaos: [um, { ...um, id: 'm2' }], integrantesDaFraternidade: [solta('i1')] }),
    ).toBe(0);
  });

  it('compara cunhada e filhos com a ficha da família', () => {
    const linhas = comparar({
      irmaos: [
        irmao({
          conjugeNome: 'Cunhada Exemplo',
          conjugeAniversarioDia: 5,
          conjugeAniversarioMes: 3,
          filhos: [
            { id: 'f1', nome: 'Ana' },
            { id: 'f2', nome: 'Bruno Exemplo' },
            { id: 'f3', nome: 'Caio' },
          ],
        }),
      ],
      pessoas: [
        {
          id: 'p1',
          nomeCompleto: 'Cunhada Exemplo',
          managedByMemberId: 'm1',
          dataNascimento: new Date('1980-03-05T12:00:00Z'),
        },
        { id: 'p2', nomeCompleto: 'Ana Exemplo' },
        { id: 'p3', nomeCompleto: 'Bruno Exemplo' },
      ],
      relacoes: [
        ['p1', 'spouse_of'],
        ['p2', 'parent_of'],
        ['p3', 'parent_of'],
      ].map(([toId, relationKind]) => ({
        fromKind: 'member',
        fromId: 'm1',
        toKind: 'familyPerson',
        toId,
        relationKind,
      })),
    });
    expect(linhas.map((l) => l.resultado)).toEqual(['igual', 'igual', 'decidir', 'igual', 'unir']);
    expect(new Set(linhas.map((l) => l.id)).size).toBe(linhas.length);
  });

  it('deixa fora os arquivos dos livros e reconhece o que já foi para a Memória', () => {
    const linhas = comparar({
      albuns: [
        { id: 'a1', titulo: 'Álbum 1' },
        { id: 'a2', titulo: 'Álbum 2' },
      ],
      arquivos: [
        { id: 'd1', titulo: 'Documento' },
        { id: 'd2', titulo: 'Livro' },
      ],
      livros: [{ fileId: 'd2' }],
      itensDaMemoria: [{ origemGalleryAlbumId: 'a1' }],
    });
    expect(linhas.map((l) => `${l.titulo}: ${l.resultado}`)).toEqual([
      'Álbum 1: igual',
      'Álbum 2: unir',
      'Documento: unir',
    ]);
  });
});

import { describe, expect, it } from 'vitest';
import { iniciaisDoNome, quadrosDeComissao } from './comissoes-publicas';
import { fotoEmTamanhoDeTela } from './foto-em-tamanho-de-tela';

const comissao = (nome: string, ...membros: string[]) => ({
  id: nome,
  nome,
  descricao: null,
  membros: membros.map((membro) => ({ nome: membro, fotoUrl: null })),
});

describe('painel das Comissões', () => {
  it('reúne as funções de um Irmão só em Memória e Cultura, no fim', () => {
    const quadros = quadrosDeComissao([
      comissao('Bibliotecário', 'Irmão A'),
      comissao('Economia e Finanças', 'Irmão B', 'Irmão C'),
      comissao('Museólogo', 'Irmão D'),
    ]);
    expect(quadros.map((quadro) => quadro.nome)).toEqual([
      'Economia e Finanças',
      'Memória e Cultura',
    ]);
    expect(quadros[1]!.membros.map((membro) => [membro.funcao, membro.nome])).toEqual([
      ['Bibliotecário', 'Irmão A'],
      ['Museólogo', 'Irmão D'],
    ]);
    expect(quadros[0]!.membros[0]!.funcao).toBeNull();
  });

  it('faz as iniciais sem partícula nem Júnior ou Neto', () => {
    expect(iniciaisDoNome('José da Silva Pereira')).toBe('JP');
    expect(iniciaisDoNome('José dos Santos Lima Júnior')).toBe('JL');
    expect(iniciaisDoNome('José')).toBe('J');
    expect(iniciaisDoNome('José Neto')).toBe('JN');
    expect(iniciaisDoNome(' ')).toBe('VL');
  });

  it('pede ao Wix a foto no tamanho da tela e não mexe em outro endereço', () => {
    expect(fotoEmTamanhoDeTela('https://static.wixstatic.com/media/a~mv2.png', 300)).toBe(
      'https://static.wixstatic.com/media/a~mv2.png/v1/fit/w_300,h_400,q_85,enc_auto/a~mv2.png',
    );
    expect(fotoEmTamanhoDeTela('https://exemplo.com/foto.jpg')).toBe(
      'https://exemplo.com/foto.jpg',
    );
  });
});

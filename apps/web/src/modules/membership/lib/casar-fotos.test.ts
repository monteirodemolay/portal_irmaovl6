import { describe, expect, it } from 'vitest';
import { casarFoto, nomeDoArquivo, type IrmaoParaFoto } from './casar-fotos';

const irmao = (id: string, nome: string): IrmaoParaFoto => ({ id, nome, fotoUrl: null });

describe('casarFoto', () => {
  const irmaos = [
    irmao('pai', 'João Pereira da Silva'),
    irmao('filho', 'João Pereira da Silva Júnior'),
    irmao('cesar', 'Marcos Cesar Lima'),
    irmao('a', 'Pedro Alves'),
    irmao('b', 'Pedro Alves'),
  ];

  it('casa pelo nome completo, sem contar acento, maiúscula, partícula e pasta', () => {
    expect(casarFoto('fotos/MARCOS CÉSAR DE LIMA.jpg', irmaos).irmaoId).toBe('cesar');
  });

  it('não troca o pai pelo filho', () => {
    expect(casarFoto('João Pereira da Silva.jpg', irmaos).irmaoId).toBe('pai');
    expect(casarFoto('João Pereira da Silva Junior.png', irmaos).irmaoId).toBe('filho');
  });

  it('homônimos ficam para a pessoa escolher', () => {
    const { irmaoId, sugestoes } = casarFoto('Pedro Alves.jpg', irmaos);
    expect(irmaoId).toBeNull();
    expect(sugestoes.sort()).toEqual(['a', 'b']);
  });

  it('nome incompleto vira sugestão, nunca escolha automática', () => {
    const { irmaoId, sugestoes } = casarFoto('João Pereira.jpg', irmaos);
    expect(irmaoId).toBeNull();
    expect(sugestoes).toContain('pai');
    expect(casarFoto('Foto 1.jpg', irmaos)).toEqual({ irmaoId: null, sugestoes: [] });
  });
});

it('nomeDoArquivo tira pasta, extensão e sublinhado', () => {
  expect(nomeDoArquivo('x/Ana_Maria.webp')).toBe('Ana Maria');
});

import { describe, expect, it } from 'vitest';
import { combinaComAGestao, comunidadeComFiltrosAntigos } from './comunidade-gestao';

const irmao = {
  cim: '12345',
  endereco: { cidade: 'Rio Verde' },
  conjugeNome: 'Cunhada Exemplo',
  filhos: [{ id: 'f1', nome: 'José Exemplo' }],
  situacao: 'ativo',
  grau: 'mestre',
} as unknown as Parameters<typeof combinaComAGestao>[0];

const combina = (termo?: string, filtros = {}) =>
  combinaComAGestao(irmao, 'Secretário', 'Irmão Modelo Advogado', termo, filtros);

describe('combinaComAGestao', () => {
  it('acha por nome, CIM, cidade, cunhada e filhos, sem ligar para acento', () => {
    for (const termo of ['modelo', '12345', 'rio verde', 'cunhada', 'jose', undefined])
      expect(combina(termo), termo).toBe(true);
    expect(combina('outro')).toBe(false);
  });

  it('soma os filtros', () => {
    expect(combina(undefined, { situacao: 'ativo', cargo: 'secretario', cidade: 'verde' })).toBe(
      true,
    );
    expect(combina(undefined, { situacao: 'falecido' })).toBe(false);
    expect(combina(undefined, { grau: 'aprendiz' })).toBe(false);
  });
});

describe('comunidadeComFiltrosAntigos', () => {
  it('leva os filtros da lista antiga e ignora a paginação', () => {
    expect(
      comunidadeComFiltrosAntigos(
        '/c',
        { nome: 'Ana', situacao: 'ativo', cargo: 'secretario', cursor: 'x', h: 'y' },
        () => 'Secretário',
      ),
    ).toBe('/c?q=Ana&situacao=ativo&cargo=Secret%C3%A1rio');
    expect(comunidadeComFiltrosAntigos('/c', {}, (c) => c)).toBe('/c');
  });
});

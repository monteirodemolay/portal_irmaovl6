import { describe, expect, it } from 'vitest';
import { entidadeDoRegistro, type EntidadeParaLigar } from './match-paramasonic-entity';

const capitulo: EntidadeParaLigar = {
  id: 'c350',
  kind: 'demolay',
  name: 'Capítulo Exemplo',
  shortName: 'DeMolays',
  unitNumber: '350',
};
const bethel: EntidadeParaLigar = {
  id: 'b7',
  kind: 'jobs_daughters',
  name: 'Bethel Exemplo',
  shortName: 'Filhas de Jó',
  unitNumber: null,
};

const registro = (unidadeNome: string | null, unidadeNumero: string | null) => ({
  affiliationKind: 'demolay' as const,
  unidadeNome,
  unidadeNumero,
});

describe('entidadeDoRegistro', () => {
  it('liga pelo número da mesma ordem', () => {
    expect(entidadeDoRegistro(registro('Outro nome', 'nº 350'), [capitulo, bethel])?.id).toBe(
      'c350',
    );
  });
  it('liga pelo nome quando o registro não tem número', () => {
    expect(entidadeDoRegistro(registro('capitulo exemplo', null), [capitulo])?.id).toBe('c350');
  });
  it('nunca liga números diferentes, mesmo com nome igual', () => {
    expect(entidadeDoRegistro(registro('Capítulo Exemplo', '12'), [capitulo])).toBeNull();
  });
  it('não liga ordens diferentes nem registro vazio', () => {
    expect(entidadeDoRegistro(registro('Bethel Exemplo', null), [bethel])).toBeNull();
    expect(entidadeDoRegistro(registro(null, null), [capitulo])).toBeNull();
  });
});

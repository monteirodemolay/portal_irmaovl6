import { describe, expect, it } from 'vitest';
import { activeStateOf, pipelineStateOf, publicationStateOf } from './publication-status';

const now = new Date('2026-12-06T12:00:00Z');

describe('situação de publicação', () => {
  it('não publicado é rascunho, mesmo com prazo vencido', () => {
    expect(
      publicationStateOf({ publicado: false, dataExpiracao: new Date('2020-01-01') }, now),
    ).toBe('rascunho');
  });
  it('publicado sem prazo ou com prazo futuro é publicado', () => {
    expect(publicationStateOf({ publicado: true }, now)).toBe('publicado');
    expect(
      publicationStateOf({ publicado: true, dataExpiracao: new Date('2027-01-01') }, now),
    ).toBe('publicado');
  });
  it('publicado com prazo vencido é encerrado', () => {
    expect(
      publicationStateOf({ publicado: true, dataExpiracao: new Date('2026-12-01') }, now),
    ).toBe('encerrado');
  });
  it('frase e link: ativo é publicado, inativo é encerrado', () => {
    expect(activeStateOf(true)).toBe('publicado');
    expect(activeStateOf(false)).toBe('encerrado');
  });

  it('etapas internas do acervo contam como rascunho até publicar', () => {
    expect(pipelineStateOf('draft')).toBe('rascunho');
    expect(pipelineStateOf('awaiting_approval')).toBe('rascunho');
    expect(pipelineStateOf('ready')).toBe('rascunho');
    expect(pipelineStateOf('published')).toBe('publicado');
    expect(pipelineStateOf('archived')).toBe('encerrado');
  });
});

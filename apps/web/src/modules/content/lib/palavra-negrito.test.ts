// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import {
  htmlColadoParaTexto,
  negritoParaAsteriscos,
  negritoPorAsteriscos,
} from './palavra-negrito';

describe('negrito da Palavra', () => {
  it('um ou dois asteriscos viram negrito; asterisco solto fica', () => {
    expect(negritoPorAsteriscos('Antes **forte** e *também* depois.')).toBe(
      'Antes <strong>forte</strong> e <strong>também</strong> depois.',
    );
    expect(negritoPorAsteriscos('5 * 3 = 15 e nota*')).toBe('5 * 3 = 15 e nota*');
    expect(negritoPorAsteriscos('** solto **')).toBe('** solto **');
  });

  it('volta para asteriscos ao reabrir', () => {
    expect(negritoParaAsteriscos('Texto <strong>forte</strong> aqui')).toBe('Texto **forte** aqui');
  });

  it('texto colado mantém o negrito como **', () => {
    const docs =
      '<b style="font-weight:normal" id="docs-internal-guid-1"><p><span>Primeiro </span><span style="font-weight:700">destaque</span><span> fim.</span></p><p><span>Segundo.</span></p></b>';
    expect(htmlColadoParaTexto(docs)).toBe('Primeiro **destaque** fim.\n\nSegundo.');
    expect(htmlColadoParaTexto('<p><strong>Tudo forte</strong></p><p>Normal</p>')).toBe(
      '**Tudo forte**\n\nNormal',
    );
  });
});

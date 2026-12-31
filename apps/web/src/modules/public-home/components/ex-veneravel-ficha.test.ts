import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { PublicGestao } from '../lib/load-public-home';
import { buildPublicBiographyViews } from '../lib/public-biography-view';
import { ExVeneravelFicha } from './ex-veneravel-ficha';

const gestao: PublicGestao = {
  id: 'g1',
  slug: '1984-1985',
  nome: '1984/1985',
  periodoInicio: '1984-06-01T12:00:00.000Z',
  periodoFim: '1985-05-31T12:00:00.000Z',
  vigente: false,
  veneravelNome: 'José Ribamar Ferreira',
  veneravelFotoUrl: null,
  logoUrl: null,
  veneravelInstagram: null,
  nota: null,
  diretoria: [
    { cargo: 'primeiro_vigilante', cargoLabel: '1º Vigilante', nome: 'Fulano', fotoUrl: null },
  ],
  comissoes: [],
};

function ficha(irmaoLogado: boolean): string {
  const [bio] = buildPublicBiographyViews([gestao], []);
  return renderToStaticMarkup(
    createElement(ExVeneravelFicha, { bio: bio!, anterior: null, posterior: null, irmaoLogado }),
  );
}

describe('ficha do Ex-Venerável', () => {
  it('convida a contribuir só no Portal fechado', () => {
    expect(ficha(true)).toContain('Contribua');
    expect(ficha(false)).not.toContain('Contribua');
    expect(ficha(false)).not.toContain('Biografia em construção');
  });

  it('não repete o Irmão abaixo do nome', () => {
    const texto = ficha(false).replace(/<nav class="mt-10[\s\S]*$/, '');
    expect(texto).toContain('Fulano');
    expect(texto).not.toContain('José Ribamar Ferreira');
  });
});

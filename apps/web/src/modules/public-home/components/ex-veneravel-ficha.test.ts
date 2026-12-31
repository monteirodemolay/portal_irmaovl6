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
    expect(ficha(false)).not.toContain('Contribuir');
    expect(ficha(false)).not.toContain('Biografia');
  });

  it('guarda o convite dentro da Biografia fechada', () => {
    expect(ficha(true)).toMatch(/<details class="vl6-bio-abre"><summary>Biografia.*Contribuir/s);
  });

  it('mostra a Gestão no mesmo quadro da Gestão atual', () => {
    const html = ficha(false);
    expect(html).toContain('As Luzes da Loja');
    expect(html).toContain('Fulano');
  });
});

import { describe, expect, it } from 'vitest';
import { MEMBER_PORTAL_MODULES } from './member-portal-modules';

describe('menu fechado do Irmão no novo back-end', () => {
  it('inclui os 13 itens mostrados por Luís, sem deixar módulo fechado de fora', () => {
    expect(MEMBER_PORTAL_MODULES.map((item) => item.label)).toEqual([
      'Início',
      'Meus compromissos',
      'Notificações',
      'Irmãos',
      'Paramaçônicas',
      'Palavra do Venerável',
      'Notícias',
      'Acervo VL6',
      'Conhecimento VL6',
      'Links Úteis',
      'Minhas cartas',
      'Configurações',
      'Visitar site da Loja',
    ]);
  });
});

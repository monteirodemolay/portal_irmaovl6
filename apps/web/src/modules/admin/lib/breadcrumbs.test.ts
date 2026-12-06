import { describe, expect, it } from 'vitest';
import { buildBreadcrumbs } from './breadcrumbs';

const items = [
  { href: '/admin/publicacoes', label: 'Publicações', exact: true },
  { href: '/admin/conteudo/avisos', label: 'Avisos' },
  { href: '/admin/conteudo/noticias', label: 'Notícias' },
];

describe('migalhas de pão do painel', () => {
  it('na lista mostra Área › Tela, sem link na tela atual', () => {
    expect(
      buildBreadcrumbs('Publicar', '/admin/publicacoes', items, '/admin/conteudo/avisos'),
    ).toEqual([{ label: 'Publicar', href: '/admin/publicacoes' }, { label: 'Avisos' }]);
  });

  it('em criação acrescenta Novo e deixa a lista clicável', () => {
    const trail = buildBreadcrumbs(
      'Publicar',
      '/admin/publicacoes',
      items,
      '/admin/conteudo/avisos/novo',
    );
    expect(trail.map((c) => c.label)).toEqual(['Publicar', 'Avisos', 'Novo']);
    expect(trail[1]?.href).toBe('/admin/conteudo/avisos');
  });

  it('em edição ou detalhe nunca passa de três níveis', () => {
    const edit = buildBreadcrumbs(
      'Publicar',
      '/admin/publicacoes',
      items,
      '/admin/conteudo/noticias/abc123/editar',
    );
    expect(edit.map((c) => c.label)).toEqual(['Publicar', 'Notícias', 'Editar']);
    const detail = buildBreadcrumbs(
      'Publicar',
      '/admin/publicacoes',
      items,
      '/admin/conteudo/noticias/abc123',
    );
    expect(detail.map((c) => c.label)).toEqual(['Publicar', 'Notícias', 'Detalhes']);
  });

  it('respeita exact: subrota da lista única não vira a própria lista', () => {
    const trail = buildBreadcrumbs(
      'Publicar',
      '/admin/publicacoes',
      items,
      '/admin/publicacoes/xyz',
    );
    expect(trail).toEqual([{ label: 'Publicar' }]);
  });
});

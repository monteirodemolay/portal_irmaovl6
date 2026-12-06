// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EventPublishStatus, type EventPublishItem } from './event-publish-status';

const publish = vi.hoisted(() => vi.fn(async () => ({ error: null })));
vi.mock('../actions/publication-workspace-actions', () => ({
  setWorkspacePublicationAction: publish,
}));
(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  publish.mockClear();
});

const base: EventPublishItem = {
  kind: 'news',
  id: 'n1',
  title: 'Sessão magna',
  published: false,
  canPublish: true,
  href: '#noticia',
};

function render(items: EventPublishItem[]) {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  act(() => root.render(createElement(EventPublishStatus, { eventId: 'e1', items })));
}
const buttons = () => Array.from(host.querySelectorAll('button')).map((b) => b.textContent);

describe('situação de publicação do acontecimento', () => {
  it('não aparece sem conteúdo', () => {
    render([]);
    expect(host.querySelector('section')).toBeNull();
  });

  it('mostra Rascunho e o botão Publicar de um item', async () => {
    render([base]);
    expect(host.textContent).toContain('Rascunho');
    expect(buttons()).toEqual(['Publicar']);
    await act(async () => host.querySelector('button')!.click());
    expect(publish).toHaveBeenCalledWith('e1', 'news', 'n1', true);
    expect(host.textContent).toContain('Publicado no Portal.');
  });

  it('oferece publicar todos só com mais de um rascunho publicável', async () => {
    render([base, { ...base, kind: 'announcement', id: 'a1', title: 'Aviso', href: '#aviso' }]);
    expect(buttons()[0]).toBe('Publicar todos os rascunhos (2)');
    await act(async () => host.querySelector('button')!.click());
    expect(publish).toHaveBeenCalledTimes(2);
  });

  it('aviso sem escolha de notificação pede para definir e fica fora do lote', () => {
    render([base, { ...base, kind: 'announcement', id: 'a1', needsNotificationChoice: true }]);
    expect(host.textContent).toContain('Definir notificação');
    expect(buttons().some((t) => t?.startsWith('Publicar todos'))).toBe(false);
  });

  it('item publicado oferece Retirar do Portal; sem permissão não oferece ação', () => {
    render([
      { ...base, published: true },
      { ...base, id: 'n2', canPublish: false },
    ]);
    expect(buttons()).toEqual(['Retirar do Portal']);
    expect(host.textContent).toContain('Publicado');
  });
});

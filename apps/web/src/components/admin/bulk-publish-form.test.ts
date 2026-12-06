// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { BulkPublishForm } from './bulk-publish-form';

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root;
let host: HTMLDivElement;
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

function render(draftCount: number) {
  host = document.createElement('div');
  document.body.append(host);
  host.innerHTML =
    '<input id="a" type="checkbox" form="f" /><input id="b" type="checkbox" form="f" />';
  const mount = document.createElement('div');
  host.append(mount);
  root = createRoot(mount);
  act(() =>
    root.render(
      createElement(BulkPublishForm, {
        formId: 'f',
        action: async () => ({ message: null, failed: false }),
        draftCount,
        noun: 'avisos',
      }),
    ),
  );
}

describe('barra de publicação em lote', () => {
  it('não aparece quando não há rascunhos', () => {
    render(0);
    expect(host.querySelector('form')).toBeNull();
  });

  it('mostra a contagem e o botão de publicar marcados', () => {
    render(2);
    expect(host.textContent).toContain('Marcar todos os rascunhos (2)');
    expect(host.querySelector('button[type="submit"]')?.textContent).toBe(
      'Publicar avisos marcados',
    );
  });

  it('"Marcar todos" liga as caixas das linhas', () => {
    render(2);
    const all = host.querySelector('form input[type="checkbox"]') as HTMLInputElement;
    act(() => all.click());
    expect((host.querySelector('#a') as HTMLInputElement).checked).toBe(true);
    expect((host.querySelector('#b') as HTMLInputElement).checked).toBe(true);
  });
});

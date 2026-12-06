// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import type { Announcement } from '@vl6/domain';
import { AnnouncementForm } from './announcement-form';

(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root;
let host: HTMLDivElement;
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

function render(props: { publishOnSave?: boolean; announcement?: Announcement }) {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  act(() =>
    root.render(
      createElement(AnnouncementForm, { action: async () => ({ error: null }), ...props }),
    ),
  );
}
const submits = () =>
  Array.from(host.querySelectorAll('button[type="submit"]')).map((b) => [
    b.textContent,
    b.getAttribute('value'),
  ]);

describe('formulário de aviso', () => {
  it('na criação avulsa oferece Salvar e publicar e Salvar como rascunho', () => {
    render({ publishOnSave: true });
    expect(submits()).toEqual([
      ['Salvar e publicar', 'publicar'],
      ['Salvar como rascunho', 'rascunho'],
    ]);
  });

  it('sem a opção (ficha do acontecimento) mantém um só botão Salvar', () => {
    render({});
    expect(submits()).toEqual([['Salvar', null]]);
  });

  it('ao editar um aviso existente mantém um só botão Salvar', () => {
    render({ publishOnSave: true, announcement: { titulo: 'x' } as Announcement });
    expect(submits()).toEqual([['Salvar', null]]);
  });
});

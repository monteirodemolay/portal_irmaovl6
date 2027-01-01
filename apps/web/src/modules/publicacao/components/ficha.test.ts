// @vitest-environment jsdom
import { biografiaDoFormulario } from '@/modules/public-biography/lib/pergunta-biografia';
import React, { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NENHUM_DESTINO } from '../lib/destinos';

const obs = vi.hoisted(() => ({ criar: vi.fn(), publicar: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: obs.refresh }),
  useSearchParams: () => new URLSearchParams(window.location.search),
}));
vi.mock('@/modules/content/actions/content-actions', () => ({
  createWorkspaceNewsAction: obs.criar,
  updateWorkspaceNewsAction: vi.fn(),
}));
vi.mock('../actions/publicacao-actions', () => ({
  publicarAcontecimentoAction: obs.publicar,
  cancelarAgendamentoAction: vi.fn(),
}));
vi.mock('@/modules/archive/actions/publish-hub-actions', () => ({
  cancelScheduledArchiveItemPublicationAction: vi.fn(),
}));
vi.mock('@/components/link', () => ({
  default: (props: Record<string, unknown>) => createElement('a', props),
}));
import { OndeSai, type DadosDeOndeSai } from './onde-sai';
import { RelatoForm } from './relato-form';

Object.assign(globalThis, { React, IS_REACT_ACT_ENVIRONMENT: true });
window.matchMedia = () => ({ matches: false }) as MediaQueryList;
window.scrollTo = () => undefined;
let root: Root, host: HTMLDivElement;
async function render(elemento: React.ReactElement) {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  await act(async () => root.render(elemento));
}
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  window.history.replaceState(null, '', '/');
  vi.clearAllMocks();
});
const chave = (nome: string) =>
  [...host.querySelectorAll('label')]
    .find((label) => label.textContent?.startsWith(nome))!
    .querySelector<HTMLInputElement>('input')!;
const botao = (nome: string) =>
  [...host.querySelectorAll('button')].find((b) => b.textContent === nome)!;

const base: DadosDeOndeSai = {
  eventId: 'e1',
  tituloDaNoticia: 'Loja recebe as famílias',
  resumoDoRelato: 'Houve um jantar.',
  destaques: null,
  capaUrl: null,
  whatsapp: {
    titulo: 'Reunião',
    data: '2027-01-16T22:30:00.000Z',
    local: 'Templo',
    relato: 'Houve um jantar.',
    destaques: null,
    gestao: null,
  },
  slug: 'reuniao',
  arquivos: '2 fotos',
  fotosSemPessoas: 0,
  dadosCompletos: true,
  rascunho: true,
  noAr: NENHUM_DESTINO,
  escolha: { ...NENHUM_DESTINO, agenda: true, noticia: true, site: true, acervo: true },
  avisoTitulo: null,
  arquivosNovos: 0,
  agendamento: null,
  acervoAgendado: [],
  pode: { agenda: true, noticia: true, site: true, acervo: true, aviso: true },
  podePublicar: true,
};

describe('Contar como foi', () => {
  it('salva texto comum como parágrafos, com o título do acontecimento', async () => {
    obs.criar.mockResolvedValue({ error: null });
    await render(
      createElement(RelatoForm, {
        eventId: 'e1',
        tituloDoAcontecimento: 'Reunião',
        irmaosComPagina: [],
      }),
    );
    const relato = host.querySelector<HTMLTextAreaElement>('[name="relato"]')!;
    relato.value = 'Um\n\nDois';
    await act(async () =>
      host.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true })),
    );
    const dados = obs.criar.mock.calls[0]![2] as FormData;
    expect(dados.get('conteudoHtml')).toBe('<p>Um</p>\n<p>Dois</p>');
    expect(dados.get('titulo')).toBe('Reunião');
    // A pergunta da biografia já vem em "Não".
    expect(biografiaDoFormulario(dados)).toEqual({ biografiaDe: null });
    expect(dados.get('categoria')).toBe('Notícias');
    expect(window.location.search).toBe('?parte=fotos');
  });
});

describe('Onde sai e Conferir', () => {
  it('nunca liga aviso nem notificação sozinho', async () => {
    await render(createElement(OndeSai, base));
    expect(chave('Aviso aos Irmãos').checked).toBe(false);
    expect(host.textContent).not.toContain('Notificar os Irmãos');
    await act(async () => chave('Aviso aos Irmãos').click());
    expect(chave('Notificar os Irmãos').checked).toBe(false);
  });
  it('publica de uma vez exatamente o que foi escolhido', async () => {
    obs.publicar.mockResolvedValue({ error: null, success: 'Publicado.' });
    await render(createElement(OndeSai, base));
    await act(async () => chave('Site da Loja').click());
    expect(host.textContent).toContain('4 lugares escolhidos');
    await act(async () => botao('Publicar agora').click());
    expect(obs.publicar).toHaveBeenCalledWith(
      'e1',
      { ...NENHUM_DESTINO, agenda: true, noticia: true, acervo: true },
      null,
    );
    expect(host.textContent).toContain('Publicado.');
  });
  it('sem relato não oferece Notícias; no ar, avisa o que sai do ar', async () => {
    await render(
      createElement(OndeSai, {
        ...base,
        tituloDaNoticia: null,
        rascunho: false,
        noAr: { ...NENHUM_DESTINO, agenda: true, acervo: true },
        escolha: { ...NENHUM_DESTINO, agenda: true, acervo: true },
      }),
    );
    expect(chave('Notícias do Portal').disabled).toBe(true);
    expect(chave('Acervo e Galeria').disabled).toBe(true);
    expect(botao('Publicar as mudanças').disabled).toBe(true);
    await act(async () => chave('Agenda').click());
    expect(host.textContent).toContain('Sai do ar ao publicar');
  });
});

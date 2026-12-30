import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('./snapshot', () => ({ invalidarBusiness: vi.fn() }));

import { lerPedidos, ligarEmpregosAoBusiness, vincularIrmaoAsEmpresas } from './ligar-perfil';

const dono = { memberId: 'm1', nome: 'Irmão Exemplo' };
const authContext = { tenantId: 't1' } as never;
const emprego = (p: object) => ({
  id: 'e1',
  empresa: 'Café Exemplo',
  cargo: 'Gerente',
  dataInicio: new Date(Date.UTC(2020, 2, 1)),
  dataFim: null,
  atual: true,
  descricao: null,
  ...p,
});

function montar(atividades: object[] = []) {
  const savePage = vi.fn(async (_c, _a, input) => ({
    ...input,
    id: 'nova',
    deletedAt: null,
    ativo: true,
  }));
  const saveActivity = vi.fn(async () => ({}));
  const container = {
    businessRepositories: {
      pages: {
        listByTenant: async () => [
          { id: 'p1', nome: 'cafe exemplo', deletedAt: null, ativo: true },
        ],
      },
      activities: { listByTenant: async () => atividades },
    },
    useCases: { business: { savePage, saveActivity } },
  } as never;
  return { container, savePage, saveActivity };
}

describe('ligarEmpregosAoBusiness', () => {
  it('empresa que já tem página é ligada, sem criar outra', async () => {
    const { container, savePage } = montar();
    const saida = await ligarEmpregosAoBusiness({
      container,
      authContext,
      dono,
      empregos: [emprego({})],
      pedidos: lerPedidos([{ id: 'e1', novaPagina: 'empresa' }]),
    });
    expect(saida[0]!.pageId).toBe('p1');
    expect(savePage).not.toHaveBeenCalled();
  });

  it('cria uma página só para dois empregos na mesma empresa nova', async () => {
    const { container, savePage } = montar();
    const saida = await ligarEmpregosAoBusiness({
      container,
      authContext,
      dono,
      empregos: [emprego({ empresa: 'Nova' }), emprego({ id: 'e2', empresa: 'nova' })],
      pedidos: lerPedidos([
        { id: 'e1', novaPagina: 'orgao' },
        { id: 'e2', novaPagina: 'orgao' },
      ]),
    });
    expect(saida.map((e) => e.pageId)).toEqual(['nova', 'nova']);
    expect(savePage).toHaveBeenCalledTimes(1);
  });

  it('solta a ligação com página que não existe nesta Loja', async () => {
    const { container } = montar();
    const saida = await ligarEmpregosAoBusiness({
      container,
      authContext,
      dono,
      empregos: [emprego({ pageId: 'de-outra-loja' })],
      pedidos: new Map(),
    });
    expect(saida[0]!.pageId).toBeNull();
  });

  it('ignora tipo de página e vínculo desconhecidos', () => {
    expect(lerPedidos([{ id: 'e1', novaPagina: 'x', vinculo: 'y' }, null]).size).toBe(0);
  });
});

describe('vincularIrmaoAsEmpresas', () => {
  const base = { authContext, memberId: 'm1', profissao: null };
  const pedidos = lerPedidos([{ id: 'e1', vinculo: 'dono' }]);

  it('inclui o Irmão na página que já existe', async () => {
    const { container, saveActivity } = montar();
    const criados = await vincularIrmaoAsEmpresas({
      ...base,
      container,
      actor: dono,
      empregos: [emprego({ pageId: 'p1' })],
      pedidos,
    });
    expect(criados).toBe(1);
    expect(saveActivity).toHaveBeenCalledWith(
      authContext,
      dono,
      expect.objectContaining({
        memberId: 'm1',
        pageId: 'p1',
        como: 'dono',
        funcao: 'Gerente',
        inicio: '2020-03',
        aceitouRegras: true,
      }),
    );
  });

  it('não repete quem já está na página nem inclui emprego encerrado', async () => {
    const { container, saveActivity } = montar([
      { memberId: 'm1', pageId: 'p1', deletedAt: null, encerrada: false },
    ]);
    const empregos = [emprego({ pageId: 'p1' })];
    expect(
      await vincularIrmaoAsEmpresas({ ...base, container, actor: dono, empregos, pedidos }),
    ).toBe(0);
    const outro = montar();
    expect(
      await vincularIrmaoAsEmpresas({
        ...base,
        container: outro.container,
        actor: dono,
        empregos: [emprego({ pageId: 'p1', atual: false })],
        pedidos,
      }),
    ).toBe(0);
    expect(saveActivity).not.toHaveBeenCalled();
  });

  it('pela Gestão, não registra aceite em nome do Irmão', async () => {
    const { container, saveActivity } = montar();
    await vincularIrmaoAsEmpresas({
      ...base,
      container,
      actor: { memberId: 'secretario', nome: 'Gestão' },
      empregos: [emprego({ pageId: 'p1' })],
      pedidos,
    });
    expect(saveActivity.mock.calls[0]!.at(2)).toMatchObject({ aceitouRegras: false });
  });
});

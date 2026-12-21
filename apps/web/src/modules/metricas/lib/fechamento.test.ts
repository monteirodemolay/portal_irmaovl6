import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Timestamp } from 'firebase-admin/firestore';

vi.mock('server-only', () => ({}));

/** Wix de mentira: guarda os itens e aplica SET/INCREMENT por caminho. */
const itens = new Map<string, Record<string, unknown>>();
function aplicar(alvo: Record<string, unknown>, caminho: string, f: (v: unknown) => unknown) {
  const partes = caminho.split('.');
  let o = alvo;
  for (const p of partes.slice(0, -1)) {
    o[p] = (o[p] as Record<string, unknown>) ?? {};
    o = o[p] as Record<string, unknown>;
  }
  const ultima = partes.at(-1)!;
  o[ultima] = f(o[ultima]);
}
vi.mock('./wix-metricas', () => ({
  COLECAO_WIX_CONFIG: 'Config',
  COLECAO_WIX_DIA: 'Dia',
  COLECAO_WIX_IRMAO_MES: 'IrmaoMes',
  COLECAO_WIX_MES: 'Mes',
  consultarItens: vi.fn(),
  removerItens: vi.fn(),
  obterItem: async (_c: unknown, col: string, id: string) =>
    structuredClone(itens.get(`${col}/${id}`) ?? null),
  salvarItem: async (_c: unknown, col: string, id: string, dados: Record<string, unknown>) => {
    itens.set(`${col}/${id}`, structuredClone(dados));
  },
  alterarItem: async (
    _c: unknown,
    col: string,
    id: string,
    base: Record<string, unknown>,
    mods: Array<{
      fieldPath: string;
      action: string;
      setFieldOptions?: { value: unknown };
      incrementFieldOptions?: { value: number };
    }>,
  ) => {
    const chave = `${col}/${id}`;
    const item = itens.get(chave) ?? structuredClone(base);
    for (const m of mods) {
      if (m.action === 'SET_FIELD') aplicar(item, m.fieldPath, () => m.setFieldOptions!.value);
      else
        aplicar(item, m.fieldPath, (v) => (Number(v) || 0) + m.incrementFieldOptions!.value);
    }
    itens.set(chave, item);
    return item;
  },
}));

const firestore: Record<string, Array<{ id: string; data: Record<string, unknown> }>> = {};
vi.mock('@vl6/infra', () => ({
  getAdminFirestore: () => ({
    collection: (nome: string) => ({
      where: () => ({
        get: async () => {
          const docs = (firestore[nome] ?? []).map((d) => ({ id: d.id, data: () => d.data }));
          return { docs, size: docs.length };
        },
      }),
    }),
  }),
}));

const { migrarDoFirestore } = await import('./fechamento');
const { COLECAO_ACESSOS, COLECAO_DIARIO, COLECAO_IRMAO_ACESSO } = await import('./colecoes');

const T = 'loja';
const bloco = { total: 2, visitas: 1, paginas: { '/': 2 } };

beforeEach(() => {
  itens.clear();
  firestore[COLECAO_DIARIO] = [
    { id: 'a', data: { tenantId: T, dia: '2026-12-19', semana: 6, site: bloco } },
    { id: 'b', data: { tenantId: T, dia: '2026-12-20', semana: 0, site: bloco } },
  ];
  firestore[COLECAO_ACESSOS] = [
    {
      id: 'x',
      data: {
        tenantId: T,
        userId: 'u1',
        caminho: '/avisos',
        timestamp: Timestamp.fromDate(new Date('2026-12-19T15:00:00Z')),
      },
    },
  ];
  firestore[COLECAO_IRMAO_ACESSO] = [{ id: 'u1', data: { tenantId: T, total: 1 } }];
});

describe('migrarDoFirestore', () => {
  it('copia tudo e marca o fim', async () => {
    const r = await migrarDoFirestore({} as never, T);
    expect(r.migrado).toBe(true);
    expect(itens.get(`Dia/${T}_2026-12-19`)).toMatchObject({ bloco: { site: { total: 2 } } });
    const estado = itens.get(`Config/${T}_estado`) as { valor: Record<string, unknown> };
    expect(typeof estado.valor.migradoEm).toBe('string');
    expect(await migrarDoFirestore({} as never, T)).toEqual({ migrado: false });
  });

  it('para pelo prazo e continua sem somar duas vezes', async () => {
    const primeira = await migrarDoFirestore({} as never, T, new Date(), -1);
    expect(primeira).toMatchObject({ migrado: false, parcial: true, copiadasAgora: 0 });

    expect(itens.has(`Dia/${T}_2026-12-19`)).toBe(false);

    const segunda = await migrarDoFirestore({} as never, T);
    expect(segunda.migrado).toBe(true);
    // Repetir depois de pronto não soma de novo.
    await migrarDoFirestore({} as never, T);
    expect(itens.get(`Dia/${T}_2026-12-19`)).toMatchObject({ bloco: { site: { total: 2 } } });
    expect(itens.get(`IrmaoMes/${T}_u1_2026-12`)).toMatchObject({ total: 1 });
  });

  it('retoma de onde parou', async () => {
    // Marca o dia 19 como já copiado (rodada anterior que parou no meio).
    itens.set(`Dia/${T}_2026-12-19`, { dia: '2026-12-19', bloco: { site: { total: 2 } } });
    itens.set(`Config/${T}_estado`, { valor: { copiados: { 'dia_2026-12-19': true } } });
    const r = await migrarDoFirestore({} as never, T);
    expect(r).toMatchObject({ migrado: true, copiadasAgora: 3 });
    expect(itens.get(`Dia/${T}_2026-12-19`)).toMatchObject({ bloco: { site: { total: 2 } } });
    expect(itens.get(`Dia/${T}_2026-12-20`)).toMatchObject({ bloco: { site: { total: 2 } } });
  });
});

import { writeFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToBuffer } from '@react-pdf/renderer';
import { describe, expect, it } from 'vitest';
import { blocoVazio } from '../lib/bloco';
import type { DadosDoPainel } from '../lib/carregar-painel';
import { lerPeriodo, mapaDeCalor } from '../lib/painel';
import { RelatorioMetricasPdf } from './relatorio-pdf';
import { montarRelatorioXlsx } from './relatorio-xlsx';

function exemplo(): DadosDoPainel {
  const periodo = lerPeriodo({ dias: '7' }, new Date('2026-12-21T15:00:00Z'));
  const dias = periodo.dias.map((d, i) => ({
    dia: d,
    semana: new Date(`${d}T12:00:00Z`).getUTCDay(),
    site: {
      ...blocoVazio(),
      visitas: 10 + i,
      total: 20 + i,
      origens: { Instagram: 5, Google: 3 },
      contatos: { WhatsApp: 1 },
      entradas: { '/': 6, '/a-maconaria': 2 },
      horas: { '20': 5 },
    },
    siteIrmaos: { ...blocoVazio(), total: 3, irmaos: { a: 3 } },
    portal: {
      ...blocoVazio(),
      total: 9,
      irmaos: { a: 4, b: i % 2 },
      paginas: { '/portal/agenda': 4 },
    },
    gestao: { ...blocoVazio(), total: 2, irmaos: { c: 2 } },
  }));
  const total = {
    site: {
      ...blocoVazio(),
      visitas: 91,
      total: 161,
      origens: { Instagram: 35 },
      contatos: { WhatsApp: 7 },
    },
    siteIrmaos: { ...blocoVazio(), total: 21 },
    portal: { ...blocoVazio(), total: 63, paginas: { '/portal/agenda': 28 } },
    gestao: { ...blocoVazio(), total: 14 },
  };
  return {
    periodo,
    geradoEm: '2026-12-21T15:00:00.000Z',
    dias,
    anterior: [],
    resumoDoMes: null,
    total,
    indicadores: {
      contas: 48,
      irmaosQueEntraram: 30,
      adesao: 63,
      adesaoAnterior: null,
      frequentes: 12,
      poucosDias: 18,
      visitas: 91,
      visitasAnterior: null,
      paginasPorVisita: 1.8,
      contatos: 7,
      contatosAnterior: null,
      leitura: 71,
      leituraAnterior: 64,
    },
    leituras: [
      '63% dos Irmãos com conta entraram.',
      'O maior movimento é na segunda, por volta das 20h.',
    ],
    calor: mapaDeCalor(dias),
    irmaos: [
      {
        userId: 'a',
        nome: 'Irmão A',
        ultimoAcesso: '2026-12-21T10:00:00Z',
        diasNoPeriodo: 7,
        paginasNoTotal: 40,
      },
      { userId: 'z', nome: 'Irmão Z', ultimoAcesso: null, diasNoPeriodo: 0, paginasNoTotal: 0 },
    ],
    afastados: [{ userId: 'z', nome: 'Irmão Z', ultimoAcesso: null, diasSemEntrar: null }],
    comunicacao: {
      avisos: [
        {
          id: '1',
          titulo: 'Recesso',
          publicadoEm: '2026-12-15T12:00:00Z',
          total: 48,
          lidas: 34,
          pedeCiencia: true,
          ciente: 20,
        },
      ],
      eventos: [
        {
          id: 'e',
          titulo: 'Sessão Magna',
          data: '2026-12-16T23:00:00Z',
          confirmados: 31,
          recusados: 4,
        },
      ],
    },
    seguranca: { exclusoes24h: 0, falhasLogin24h: 2 },
    sentry: { ok: false, motivo: 'sem chave' },
    uso: { porColecao: {}, total: 214 },
    mesesFechados: [],
    historico: [],
  };
}

describe('Relatórios do Painel', () => {
  it('monta o PDF', async () => {
    const doc = createElement(RelatorioMetricasPdf, {
      dados: exemplo(),
      brasao: null,
      nomeDaLoja: 'Loja Maçônica Verdadeira Luz nº 06',
    }) as unknown as Parameters<typeof renderToBuffer>[0];
    const pdf = await renderToBuffer(doc);
    expect(pdf.subarray(0, 4).toString()).toBe('%PDF');
    if (process.env.SALVAR_RELATORIO) writeFileSync('/tmp/relatorio-teste.pdf', pdf);
  }, 30_000);

  it('monta o Excel com as abas', async () => {
    const xlsx = await montarRelatorioXlsx(exemplo(), 'Loja');
    expect(xlsx.subarray(0, 2).toString()).toBe('PK');
    if (process.env.SALVAR_RELATORIO) writeFileSync('/tmp/relatorio-teste.xlsx', xlsx);
  });
});

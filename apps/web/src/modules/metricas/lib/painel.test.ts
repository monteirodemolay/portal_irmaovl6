import { describe, expect, it } from 'vitest';
import { blocoVazio, type Bloco } from './bloco';
import {
  afastados,
  calcularIndicadores,
  diasPorIrmao,
  escreverLeituras,
  horarioDePico,
  lerPeriodo,
  mapaDeCalor,
  textoDaVariacao,
  variacao,
  type DiaDoPainel,
} from './painel';

const agora = new Date('2026-12-21T15:00:00Z'); // 12h de 21/12 em Brasília

function bloco(extra: Partial<Bloco> = {}): Bloco {
  return { ...blocoVazio(), ...extra };
}

function dia(d: string, extra: Partial<DiaDoPainel> = {}): DiaDoPainel {
  return {
    dia: d,
    semana: new Date(`${d}T12:00:00Z`).getUTCDay(),
    site: bloco(),
    siteIrmaos: bloco(),
    portal: bloco(),
    gestao: bloco(),
    ...extra,
  };
}

describe('Período do Painel', () => {
  it('usa 30 dias por padrão, com o período anterior logo antes', () => {
    const p = lerPeriodo({}, agora);
    expect(p.dias).toHaveLength(30);
    expect(p.dias.at(-1)).toBe('2026-12-21');
    expect(p.anterior).toHaveLength(30);
    expect(p.anterior.at(-1)).toBe('2026-11-21');
  });

  it('aceita 7 e 90 dias e recusa outros números', () => {
    expect(lerPeriodo({ dias: '7' }, agora).dias).toHaveLength(7);
    expect(lerPeriodo({ dias: '90' }, agora).dias).toHaveLength(90);
    expect(lerPeriodo({ dias: '5' }, agora).dias).toHaveLength(30);
  });

  it('mês fechado compara com o mês anterior', () => {
    const p = lerPeriodo({ mes: '2026-11' }, agora);
    expect(p.tipo).toBe('mes');
    expect(p.dias[0]).toBe('2026-11-01');
    expect(p.dias.at(-1)).toBe('2026-11-30');
    expect(p.anterior[0]).toBe('2026-10-01');
    expect(p.rotulo).toBe('novembro de 2026');
  });

  it('o mês atual vai só até hoje', () => {
    const p = lerPeriodo({ mes: '2026-12' }, agora);
    expect(p.dias.at(-1)).toBe('2026-12-21');
    expect(p.anterior).toHaveLength(21);
  });

  it('intervalo fica dentro dos 3 meses guardados', () => {
    const p = lerPeriodo({ de: '2026-01-01', ate: '2026-12-31' }, agora);
    expect(p.tipo).toBe('intervalo');
    expect(p.dias[0]).toBe('2026-09-01');
    expect(p.dias.at(-1)).toBe('2026-12-21');
  });
});

describe('Comparação', () => {
  it('base pequena mostra o número, não a porcentagem', () => {
    expect(variacao(5, 2)).toEqual({ tipo: 'numero', diferenca: 3, anterior: 2 });
    expect(textoDaVariacao(variacao(5, 2))).toBe('+3 sobre o período anterior (2)');
  });

  it('base de 20 ou mais mostra porcentagem', () => {
    expect(textoDaVariacao(variacao(30, 20))).toBe('+50% sobre o período anterior');
  });

  it('sem período anterior diz sem base', () => {
    expect(textoDaVariacao(variacao(10, null))).toBe('sem base para comparar');
  });
});

describe('Indicadores', () => {
  const dias = [
    dia('2026-12-19', {
      portal: bloco({ irmaos: { a: 3 } }),
      site: bloco({ visitas: 4, total: 6 }),
    }),
    dia('2026-12-20', {
      siteIrmaos: bloco({ irmaos: { a: 1, b: 2 } }),
      site: bloco({ visitas: 6, total: 9, contatos: { WhatsApp: 2 } }),
    }),
    dia('2026-12-21', { gestao: bloco({ irmaos: { c: 5 } }) }),
  ];

  it('conta dias diferentes por Irmão em qualquer bloco logado', () => {
    const r = diasPorIrmao(dias);
    expect(r.get('a')).toBe(2);
    expect(r.get('b')).toBe(1);
    expect(r.get('c')).toBe(1);
  });

  it('adesão só considera contas ativas', () => {
    const ind = calcularIndicadores({
      dias,
      anterior: [],
      contasAtivas: ['a', 'b', 'x', 'y'],
      comunicacao: null,
      comunicacaoAnterior: null,
    });
    expect(ind.irmaosQueEntraram).toBe(2);
    expect(ind.adesao).toBe(50);
    expect(ind.adesaoAnterior).toBeNull();
    expect(ind.visitas).toBe(10);
    expect(ind.paginasPorVisita).toBe(1.5);
    expect(ind.contatos).toBe(2);
  });

  it('leitura média dos Avisos pondera pelos destinatários', () => {
    const ind = calcularIndicadores({
      dias,
      anterior: [],
      contasAtivas: ['a'],
      comunicacao: {
        avisos: [
          {
            id: '1',
            titulo: 'A',
            publicadoEm: '',
            total: 10,
            lidas: 5,
            pedeCiencia: false,
            ciente: 0,
          },
          {
            id: '2',
            titulo: 'B',
            publicadoEm: '',
            total: 30,
            lidas: 27,
            pedeCiencia: true,
            ciente: 20,
          },
        ],
        eventos: [],
      },
      comunicacaoAnterior: null,
    });
    expect(ind.leitura).toBe(80);
  });
});

describe('Afastados, calor e leituras', () => {
  it('lista quem está há 60 dias ou mais e quem nunca entrou', () => {
    const lista = afastados(
      [
        { userId: 'a', nome: 'A', ultimoAcesso: new Date('2026-12-01T12:00:00Z') },
        { userId: 'b', nome: 'B', ultimoAcesso: new Date('2026-09-01T12:00:00Z') },
        { userId: 'c', nome: 'C', ultimoAcesso: null },
      ],
      agora,
    );
    expect(lista.map((x) => x.userId)).toEqual(['c', 'b']);
  });

  it('acha o horário de pico', () => {
    const m = mapaDeCalor([dia('2026-12-21', { portal: bloco({ horas: { '20': 9, '10': 2 } }) })]);
    expect(horarioDePico(m)).toEqual({ semana: 1, hora: 20, valor: 9 });
  });

  it('escreve leituras só com o que há', () => {
    const periodo = lerPeriodo({ dias: '7' }, agora);
    const frases = escreverLeituras({
      ind: {
        contas: 40,
        irmaosQueEntraram: 22,
        adesao: 55,
        adesaoAnterior: null,
        frequentes: 10,
        poucosDias: 12,
        visitas: 30,
        visitasAnterior: 20,
        paginasPorVisita: 2,
        contatos: 0,
        contatosAnterior: null,
        leitura: null,
        leituraAnterior: null,
      },
      site: bloco({ origens: { Instagram: 20, Google: 10 } }),
      pico: { semana: 1, hora: 20 },
      afastados: 3,
      periodo,
    });
    expect(frases[0]).toContain('55% dos Irmãos com conta entraram');
    expect(frases[0]).toContain('acima da meta de 50%');
    expect(frases[1]).toBe(
      'As visitas do público subiram 50% sobre os 7 dias anteriores, e a maior parte veio de Instagram.',
    );
    expect(frases.some((f) => f.includes('contato'))).toBe(false);
    expect(frases).toContain('O maior movimento é na segunda, por volta das 20h.');
  });
});

describe('Nomes das telas', async () => {
  const { rotuloDoCaminho } = await import('./rotulos');
  it('dá nome às páginas do site único e às fichas', () => {
    expect(rotuloDoCaminho('/portal/comunidade/:id')).toBe('Comunidade · uma ficha');
    expect(rotuloDoCaminho('/gestoes')).toBe('Gestões');
    expect(rotuloDoCaminho('/portal')).toBe('Início do Portal');
  });
});

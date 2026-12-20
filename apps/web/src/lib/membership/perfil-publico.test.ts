import { describe, expect, it } from 'vitest';
import { anosDeLoja, emComum, montarCaminho, montarVcard, totalDeCargos } from './perfil-publico';

const d = (s: string) => new Date(`${s}T00:00:00Z`);

describe('perfil público do Irmão', () => {
  it('monta a linha do tempo do mais recente ao mais antigo', () => {
    const marcos = montarCaminho(
      {
        dataIniciacao: d('2011-03-08'),
        dataElevacao: d('2012-04-10'),
        dataExaltacao: d('2013-05-20'),
        cargos: [
          { cargo: 'Orador', gestaoId: 'g26', gestaoNome: 'Gestão 2026/2027', dataInicio: d('2026-07-01'), dataFim: null },
        ],
        comissoes: [],
      },
      null,
      null,
    );
    expect(marcos.map((m) => m.titulo)).toEqual(['Orador', 'Exaltação', 'Elevação', 'Iniciação']);
    expect(marcos[0]?.atual).toBe(true);
  });

  it('escreve o cargo por extenso, une registros repetidos e mostra datas completas', () => {
    const marcos = montarCaminho(
      {
        dataIniciacao: d('2014-03-25'),
        dataElevacao: null,
        dataExaltacao: null,
        cargos: [
          { cargo: 'veneravel_mestre', gestaoId: 'g26', gestaoNome: '2026/2027', dataInicio: d('2026-06-01'), dataFim: null },
          { cargo: 'veneravel_mestre', gestaoId: 'g26', gestaoNome: '2026/2027', dataInicio: d('2026-06-20'), dataFim: d('2026-12-01') },
          { cargo: 'primeiro_vigilante', gestaoId: 'g25', gestaoNome: '2025/2026', dataInicio: d('2025-06-01'), dataFim: d('2026-05-31') },
        ],
        comissoes: [],
      },
      null,
      null,
    );
    expect(marcos.map((m) => m.titulo)).toEqual(['Venerável Mestre', '1º Vigilante', 'Iniciação']);
    expect(marcos[0]).toMatchObject({ quando: 'Gestão 2026/2027', detalhe: 'Desde 01/06/2026', atual: true });
    expect(marcos[1]?.detalhe).toBe('De 01/06/2025 a 31/05/2026');
    expect(marcos[2]?.quando).toBe('25 de março de 2014');
  });

  it('conta anos completos de Loja', () => {
    expect(anosDeLoja(d('2011-03-08'), d('2026-12-18'))).toBe(15);
    expect(anosDeLoja(d('2011-12-20'), d('2026-12-18'))).toBe(14);
    expect(anosDeLoja(null, d('2026-12-18'))).toBeNull();
  });

  it('não conta o mesmo cargo na mesma Gestão duas vezes', () => {
    const c = { cargo: 'Orador', gestaoId: 'g1', gestaoNome: 'G', dataInicio: d('2020-01-01'), dataFim: null };
    expect(totalDeCargos([c, { ...c }, { ...c, gestaoId: 'g2' }])).toBe(2);
  });

  it('acha pontos em comum e ignora o próprio perfil', () => {
    const perfil = {
      memberId: 'b',
      dataIniciacao: d('2011-03-08'),
      profissao: 'Engenheiro Agrônomo',
      irmaosGemeos: [{ tipo: 'exaltacao' as const, colegas: [{ memberId: 'a' }] }],
    };
    expect(
      emComum({ memberId: 'a', dataIniciacao: d('2011-09-01'), profissao: 'engenheiro agronomo' }, perfil),
    ).toEqual(['Exaltados juntos', 'Iniciados em 2011', 'Também Engenheiro Agrônomo']);
    expect(emComum({ memberId: 'b', dataIniciacao: null, profissao: null }, perfil)).toEqual([]);
  });

  it('vCard só com contato autorizado', () => {
    expect(montarVcard({ nome: 'João', telefone: null, whatsapp: null, email: null, profissao: null, empresa: null })).toBeNull();
    const v = montarVcard({ nome: 'João', telefone: null, whatsapp: '64999990000', email: 'j@x.com', profissao: null, empresa: 'A, B' });
    expect(v).toContain('FN:Ir. João');
    expect(v).toContain('ORG:A\\, B');
    expect(v).toContain('TEL;TYPE=CELL:64999990000');
  });
});

import { describe, expect, it } from 'vitest';
import { aparar, chaveWix, montarGravacoes, textoDaChave, type LoteDeAcesso } from './lote';

const agora = new Date('2026-12-20T15:00:00Z'); // 12h em Brasília

function lote(extra: Partial<LoteDeAcesso> = {}): LoteDeAcesso {
  return {
    tenantId: 't1',
    onde: 'portal',
    userId: 'u1',
    aparelho: { tipo: 'Celular', sistema: 'Android', navegador: 'Chrome' },
    paginas: [
      { caminho: '/inicio', em: agora.getTime() - 60_000 },
      { caminho: '/agenda?x=1', em: agora.getTime() - 30_000 },
      { caminho: '/inicio', em: agora.getTime() },
    ],
    novaVisita: true,
    novoVisitanteHoje: true,
    origem: 'Google',
    ...extra,
  };
}

function somaDe(
  mods: Array<{ fieldPath: string; incrementFieldOptions?: { value: number } }>,
  campo: string,
) {
  return mods.find((m) => m.fieldPath === campo)?.incrementFieldOptions?.value;
}

describe('Lote das Métricas no Wix', () => {
  it('junta as páginas da visita em uma gravação por dia', () => {
    const g = montarGravacoes(lote(), agora);
    expect(g.dias).toHaveLength(1);
    const d = g.dias[0]!;
    expect(d.id).toBe('t1_2026-12-20');
    expect(somaDe(d.modificacoes, 'bloco.portal.total')).toBe(3);
    expect(somaDe(d.modificacoes, 'bloco.portal.paginas./inicio')).toBe(2);
    expect(somaDe(d.modificacoes, 'bloco.portal.paginas./agenda')).toBe(1);
    expect(somaDe(d.modificacoes, 'bloco.portal.horas.11')).toBe(2);
    expect(somaDe(d.modificacoes, 'bloco.portal.visitas')).toBe(1);
    expect(somaDe(d.modificacoes, 'bloco.portal.visitantes')).toBe(1);
    expect(somaDe(d.modificacoes, 'bloco.portal.origens.Google')).toBe(1);
    expect(somaDe(d.modificacoes, 'bloco.portal.irmaos.u1')).toBe(3);
  });

  it('guarda o mês e o resumo geral do Irmão', () => {
    const g = montarGravacoes(lote(), agora);
    expect(g.irmao?.meses[0]?.id).toBe('t1_u1_2026-12');
    expect(somaDe(g.irmao!.meses[0]!.modificacoes, 'total')).toBe(3);
    expect(somaDe(g.irmao!.geral, 'valor.u1.total')).toBe(3);
    const ultima = g.irmao!.geral.find((m) => m.fieldPath === 'valor.u1.ultimaTela');
    expect(ultima?.setFieldOptions?.value).toBe('/inicio');
  });

  it('visitante do Site não vira Irmão', () => {
    const g = montarGravacoes(lote({ onde: 'site', userId: null }), agora);
    expect(g.irmao).toBeNull();
    expect(somaDe(g.dias[0]!.modificacoes, 'bloco.site.total')).toBe(3);
  });

  it('corrige relógio errado do aparelho e ignora endereços de API', () => {
    const g = montarGravacoes(
      lote({
        paginas: [
          { caminho: '/x', em: 0 },
          { caminho: '/api/y', em: agora.getTime() },
        ],
      }),
      agora,
    );
    expect(somaDe(g.dias[0]!.modificacoes, 'bloco.portal.total')).toBe(1);
    expect(g.dias[0]!.dia).toBe('2026-12-20');
  });

  it('protege o ponto das chaves e volta ao texto original', () => {
    expect(chaveWix('/arquivo.pdf')).not.toContain('.');
    expect(textoDaChave(chaveWix('/arquivo.pdf'))).toBe('/arquivo.pdf');
  });

  it('apara as páginas recentes só quando passam do limite', () => {
    const poucas = Object.fromEntries(Array.from({ length: 10 }, (_, i) => [String(i), {}]));
    expect(aparar(poucas)).toBeNull();
    const muitas = Object.fromEntries(
      Array.from({ length: 400 }, (_, i) => [String(1000 + i), {}]),
    );
    const r = aparar(muitas)!;
    expect(Object.keys(r)).toHaveLength(300);
    expect(r['1399']).toBeDefined();
    expect(r['1000']).toBeUndefined();
  });
});

import { describe, expect, it } from 'vitest';
import type { UpcomingAnniversaryEntry } from '@vl6/domain';
import { montarFatos, montarRoteiro } from './fatos';
import {
  MENSAGENS_FAMILIARES,
  MENSAGENS_IRMAOS,
  escolherMensagemAniversario,
} from './mensagens-aniversario';
import { linkWhatsapp, numeroWhatsapp, rotuloSemana, segundaDaSemana, quandoTexto } from './semana';

function entrada(o: Partial<UpcomingAnniversaryEntry>): UpcomingAnniversaryEntry {
  return {
    memberId: 'm1',
    nomeCompleto: 'João Pereira',
    fotoUrl: null,
    grau: 'mestre',
    kind: 'nascimento',
    data: new Date(2026, 11, 16),
    dia: 16,
    mes: 12,
    anosCompletos: 40,
    diasAte: 2,
    anoOcorrencia: 2026,
    anoConhecido: true,
    whatsapp: null,
    conjugeNome: null,
    filhoNome: null,
    familiarWhatsapp: null,
    filhoId: null,
    filhoSexo: null,
    ...o,
  };
}

describe('semana fechada', () => {
  it('acha a segunda-feira, inclusive no domingo', () => {
    expect(segundaDaSemana('2026-12-19')).toBe('2026-12-14');
    expect(segundaDaSemana('2026-12-20')).toBe('2026-12-14');
    expect(segundaDaSemana('2026-12-14')).toBe('2026-12-14');
  });
  it('rotula semanas que viram o mês', () => {
    expect(rotuloSemana('2026-12-14')).toBe('14 a 20 de dezembro');
    expect(rotuloSemana('2026-12-28')).toBe('28 de dezembro a 3 de janeiro');
  });
  it('diz quando', () => {
    expect(quandoTexto('2026-12-19', '2026-12-19')).toBe('hoje');
    expect(quandoTexto('2026-12-20', '2026-12-19')).toBe('amanhã');
    expect(quandoTexto('2026-12-15', '2026-12-19')).toBe('já passou');
  });
  it('monta o número e o link do WhatsApp', () => {
    expect(numeroWhatsapp('(64) 99999-0000')).toBe('5564999990000');
    expect(numeroWhatsapp('123')).toBeNull();
    expect(linkWhatsapp(null, 'oi')).toBe('https://wa.me/?text=oi');
  });
});

describe('crítica das comemorações', () => {
  it('separa o próprio Irmão, os Irmãos, a Iniciação e as famílias', () => {
    const fatos = montarFatos(
      [
        entrada({ memberId: 'eu', kind: 'iniciacao', anosCompletos: 8 }),
        entrada({ kind: 'nascimento' }),
        entrada({ kind: 'iniciacao', anosCompletos: 25 }),
        entrada({ kind: 'conjuge', conjugeNome: 'Maria Helena', anoConhecido: false }),
      ],
      { meuMemberId: 'eu', hoje: '2026-12-19' },
    );
    expect(fatos.map((f) => f.grupo).sort()).toEqual([
      'familias',
      'iniciacao',
      'irmaos',
      'proprio',
    ]);
    const familiar = fatos.find((f) => f.grupo === 'familias')!;
    expect(familiar.detalhe).toBe('Esposa do Ir. João Pereira');
    expect(familiar.anos).toBeNull();
    expect(fatos.find((f) => f.grupo === 'iniciacao')!.detalhe).toBe('25 anos de Iniciação');
    expect(fatos.find((f) => f.grupo === 'irmaos')!.detalhe).toBe('40 anos');
  });

  it('não mostra idade sem ano conhecido e ignora Elevação/Exaltação', () => {
    const fatos = montarFatos([entrada({ anoConhecido: false }), entrada({ kind: 'elevacao' })], {
      meuMemberId: null,
      hoje: '2026-12-19',
    });
    expect(fatos).toHaveLength(1);
    expect(fatos[0]!.detalhe).toBe('Aniversário');
  });

  it('monta o roteiro do Chanceler', () => {
    const fatos = montarFatos([entrada({ kind: 'iniciacao', anosCompletos: 3, dia: 19 })], {
      meuMemberId: null,
      hoje: '2026-12-19',
    });
    const texto = montarRoteiro(fatos, '14 a 20 de dezembro');
    expect(texto).toContain('Aniversários de Iniciação: Ir. João Pereira, 3 anos, no sábado.');
    expect(texto).toContain('Venerável Mestre');
  });
});

describe('mensagens de aniversário', () => {
  it('tem 30 mensagens para os Irmãos e 10 para os familiares', () => {
    expect(MENSAGENS_IRMAOS).toHaveLength(30);
    expect(MENSAGENS_FAMILIARES).toHaveLength(10);
  });
  it('é estável no ano e muda no ano seguinte', () => {
    const base = { chave: 'm1__nascimento__', nome: 'João Pereira', tipo: 'irmao' as const };
    const a = escolherMensagemAniversario({ ...base, ano: 2026 });
    expect(escolherMensagemAniversario({ ...base, ano: 2026 })).toBe(a);
    expect(escolherMensagemAniversario({ ...base, ano: 2027 })).not.toBe(a);
    expect(a).not.toContain('{nome}');
  });
  it('não chama filho de Cunhada', () => {
    for (let ano = 2020; ano < 2040; ano += 1) {
      const t = escolherMensagemAniversario({
        chave: 'm1__filho__f1',
        ano,
        nome: 'Lucas',
        tipo: 'filho',
        irmaoNome: 'Carlos Andrade',
      });
      expect(t).not.toContain('Cunhada');
      expect(t).not.toContain('{irmao}');
    }
  });
});

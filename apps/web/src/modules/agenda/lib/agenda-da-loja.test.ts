import { describe, expect, it } from 'vitest';
import type { Event } from '@vl6/domain';
import { agruparPorMes, montarAgenda, quandoSera } from './agenda-da-loja';

const agora = new Date('2026-12-29T12:00:00Z');

function evento(dados: Partial<Event>): Event {
  return {
    id: 'e',
    tenantId: 't1',
    tipo: 'sessao',
    titulo: 'Sessão Ordinária',
    descricao: null,
    local: 'Templo da Loja',
    dataInicio: new Date('2027-01-11T23:00:00Z'),
    dataFim: null,
    exigeConfirmacaoPresenca: false,
    deletedAt: null,
    ...dados,
  } as Event;
}

describe('montarAgenda', () => {
  it('monta a linha no horário de Brasília, com o mês em minúsculas certas', () => {
    const [item] = montarAgenda([evento({})], agora).proximos;
    expect(item).toMatchObject({
      chave: '2027-01-11',
      dia: '11',
      semana: 'seg',
      mes: 'Janeiro de 2027',
      hora: '20h',
      dataPorExtenso: 'Segunda-feira, 11 de janeiro',
      grupo: 'sessao',
    });
  });

  it('deixa aniversário de fora', () => {
    const agenda = montarAgenda([evento({ tipo: 'aniversario' })], agora);
    expect([...agenda.proximos, ...agenda.realizados]).toEqual([]);
  });

  it('separa reunião de evento e troca local vazio por nada', () => {
    const itens = montarAgenda(
      [
        evento({ id: 'r', tipo: 'reuniao', local: '—' }),
        evento({ id: 'p', tipo: 'palestra', dataInicio: new Date('2027-01-12T22:30:00Z') }),
      ],
      agora,
    ).proximos;
    expect(itens.map((i) => [i.grupo, i.rotulo, i.local, i.hora])).toEqual([
      ['reuniao', 'Reunião', null, '20h'],
      ['evento', 'Palestra', 'Templo da Loja', '19h30'],
    ]);
  });

  it('mantém em Próximos o compromisso de hoje que já começou', () => {
    const noite = new Date('2026-12-30T01:30:00Z'); // 22h30 do dia 29 em Brasília
    const hoje = evento({
      dataInicio: new Date('2026-12-29T23:00:00Z'),
      dataFim: new Date('2026-12-30T04:00:00Z'),
    });
    expect(montarAgenda([hoje], noite).proximos).toHaveLength(1);
    expect(montarAgenda([hoje], new Date('2026-12-30T12:00:00Z')).realizados).toHaveLength(1);
  });

  it('mostra os realizados do mais recente para o mais antigo', () => {
    const agenda = montarAgenda(
      [
        evento({ id: 'a', dataInicio: new Date('2026-12-07T23:00:00Z') }),
        evento({ id: 'b', dataInicio: new Date('2026-12-14T23:00:00Z') }),
      ],
      agora,
    );
    expect(agenda.realizados.map((i) => i.id)).toEqual(['b', 'a']);
  });

  it('recesso em andamento vira faixa e não ocupa o lugar do próximo compromisso', () => {
    const agenda = montarAgenda(
      [
        evento({
          id: 'rec',
          tipo: 'recesso',
          titulo: 'Recesso Maçônico',
          dataInicio: new Date('2026-12-20T03:00:00Z'),
          dataFim: new Date('2027-01-11T02:59:00Z'),
        }),
        evento({ id: 's' }),
      ],
      agora,
    );
    expect(agenda.recesso).toEqual({ titulo: 'Recesso Maçônico', ate: '10 de janeiro' });
    expect(agenda.proximos.map((i) => i.id)).toEqual(['s']);
  });
});

describe('apoio da lista', () => {
  it('conta os dias de calendário', () => {
    expect(quandoSera('2026-12-29', '2026-12-29')).toBe('hoje');
    expect(quandoSera('2026-12-30', '2026-12-29')).toBe('amanhã');
    expect(quandoSera('2027-01-11', '2026-12-29')).toBe('em 13 dias');
  });

  it('agrupa por mês na ordem da lista', () => {
    const itens = montarAgenda(
      [
        evento({ id: '1' }),
        evento({ id: '2', dataInicio: new Date('2027-01-18T23:00:00Z') }),
        evento({ id: '3', dataInicio: new Date('2027-02-01T23:00:00Z') }),
      ],
      agora,
    ).proximos;
    expect(agruparPorMes(itens).map((g) => [g.mes, g.itens.length])).toEqual([
      ['Janeiro de 2027', 2],
      ['Fevereiro de 2027', 1],
    ]);
  });
});

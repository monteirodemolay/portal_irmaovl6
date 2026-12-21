import { describe, expect, it } from 'vitest';
import {
  avisoDeSituacaoDeEmprestimo,
  eventoMereceLembreteDoDia,
  eventoNaJanelaDeAviso,
  irmaoAAvisarDoLaco,
  situacaoDeEmprestimoAvisa,
} from './regras-de-aviso';

const agora = new Date('2026-12-21T12:00:00Z');
const dias = (n: number) => new Date(agora.getTime() + n * 24 * 60 * 60 * 1000);

describe('eventoNaJanelaDeAviso', () => {
  it('avisa evento dos próximos 30 dias', () => {
    expect(eventoNaJanelaDeAviso([dias(3)], agora)).toBe(true);
    expect(eventoNaJanelaDeAviso([dias(30)], agora)).toBe(true);
  });
  it('não avisa evento passado nem distante', () => {
    expect(eventoNaJanelaDeAviso([dias(-1)], agora)).toBe(false);
    expect(eventoNaJanelaDeAviso([dias(45)], agora)).toBe(false);
  });
  it('mudança que traz ou leva o evento para a janela avisa', () => {
    expect(eventoNaJanelaDeAviso([dias(60), dias(10)], agora)).toBe(true);
    expect(eventoNaJanelaDeAviso([dias(10), dias(60)], agora)).toBe(true);
  });
});

describe('eventoMereceLembreteDoDia', () => {
  it('Sessão e evento de presença indispensável têm lembrete', () => {
    expect(eventoMereceLembreteDoDia({ tipo: 'sessao', exigeConfirmacaoPresenca: false })).toBe(true);
    expect(eventoMereceLembreteDoDia({ tipo: 'evento', exigeConfirmacaoPresenca: true })).toBe(true);
  });
  it('demais eventos, aniversário e recesso não têm', () => {
    expect(eventoMereceLembreteDoDia({ tipo: 'palestra', exigeConfirmacaoPresenca: false })).toBe(false);
    expect(eventoMereceLembreteDoDia({ tipo: 'aniversario', exigeConfirmacaoPresenca: true })).toBe(false);
    expect(eventoMereceLembreteDoDia({ tipo: 'recesso', exigeConfirmacaoPresenca: false })).toBe(false);
  });
});

describe('empréstimo da Biblioteca', () => {
  it('só aprovado, recusado e atrasado avisam', () => {
    for (const s of ['aprovado', 'recusado', 'atrasado']) expect(situacaoDeEmprestimoAvisa(s)).toBe(true);
    for (const s of ['solicitado', 'retirado', 'devolvido', 'cancelado'])
      expect(situacaoDeEmprestimoAvisa(s)).toBe(false);
  });
  it('aprovado vira "liberado para retirada"', () => {
    expect(avisoDeSituacaoDeEmprestimo('aprovado').titulo).toBe('Livro liberado para retirada');
  });
});

import { notificacaoDeTipoCortado } from './regras-de-aviso';

describe('notificacaoDeTipoCortado', () => {
  it('reconhece os tipos cortados', () => {
    expect(notificacaoDeTipoCortado({ tipo: 'event', titulo: 'Novo(a) Sessão: Ordinária' })).toBe(true);
    expect(notificacaoDeTipoCortado({ tipo: 'event', titulo: 'Lembrete: Sessão é hoje' })).toBe(true);
    expect(notificacaoDeTipoCortado({ tipo: 'acervo', titulo: 'Novidade no Acervo: Foto' })).toBe(true);
    expect(notificacaoDeTipoCortado({ tipo: 'acervo', titulo: 'Empréstimo retirado' })).toBe(true);
    expect(
      notificacaoDeTipoCortado({ tipo: 'news', titulo: 'Notícia do site VL6 publicada no Portal' }),
    ).toBe(true);
  });
  it('mantém o que continua existindo', () => {
    expect(notificacaoDeTipoCortado({ tipo: 'event', titulo: 'Sessão cancelada(o): X' })).toBe(false);
    expect(notificacaoDeTipoCortado({ tipo: 'acervo', titulo: 'Livro com devolução atrasada' })).toBe(false);
    expect(notificacaoDeTipoCortado({ tipo: 'announcement', titulo: 'Novo(a) qualquer' })).toBe(false);
    expect(notificacaoDeTipoCortado({ tipo: 'system', titulo: 'Política atualizada' })).toBe(false);
  });
});

describe('irmaoAAvisarDoLaco', () => {
  const base = {
    fromKind: 'member',
    fromId: 'joao',
    toKind: 'member',
    toId: 'carlos',
    confirmationStatus: 'pending',
    quemCadastrouMemberId: 'joao',
  };
  it('avisa só o Irmão citado', () => {
    expect(irmaoAAvisarDoLaco(base)).toBe('carlos');
    expect(irmaoAAvisarDoLaco({ ...base, quemCadastrouMemberId: 'carlos' })).toBe('joao');
  });
  it('não avisa laço com familiar de fora nem laço já resolvido', () => {
    expect(irmaoAAvisarDoLaco({ ...base, toKind: 'familyPerson' })).toBeNull();
    expect(irmaoAAvisarDoLaco({ ...base, confirmationStatus: 'confirmed' })).toBeNull();
  });
});

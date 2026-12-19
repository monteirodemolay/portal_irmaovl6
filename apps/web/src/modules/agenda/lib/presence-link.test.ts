import { describe, expect, it } from 'vitest';
import {
  buildPresenceInvite,
  buildPresenceList,
  presenceDateLabel,
  presenceLinkUrl,
} from './presence-link';

const event = {
  id: 'abc123',
  titulo: 'Sessão Magna de Iniciação',
  // 20:00 em Brasília
  dataInicio: new Date('2027-01-25T23:00:00.000Z'),
  local: 'Templo da Verdadeira Luz',
  traje: 'Maçônico',
  chegadaSugerida: '19h30',
};

describe('presence-link', () => {
  it('monta o link único do evento', () => {
    expect(presenceLinkUrl('abc123')).toBe('https://portal.vl6.com.br/presenca/abc123');
  });

  it('usa o horário de Brasília', () => {
    expect(presenceDateLabel(event.dataInicio)).toBe('segunda-feira, 25/01, às 20:00');
  });

  it('convite traz data, local, traje e link', () => {
    const text = buildPresenceInvite(event);
    expect(text).toContain('*Sessão Magna de Iniciação*');
    expect(text).toContain('📍 Templo da Verdadeira Luz');
    expect(text).toContain('Traje: Maçônico');
    expect(text).toContain('Chegada: 19h30');
    expect(text).toContain('https://portal.vl6.com.br/presenca/abc123');
  });

  it('lista numera confirmados e lista de espera', () => {
    const text = buildPresenceList(event, ['Ana', 'Beto'], ['Caio']);
    expect(text).toContain('1. Ana\n2. Beto');
    expect(text).toContain('⏳ Lista de espera:\n1. Caio');
    expect(text).toContain('https://portal.vl6.com.br/presenca/abc123');
  });

  it('lista vazia avisa que ninguém confirmou', () => {
    expect(buildPresenceList(event, [])).toContain('Ninguém confirmou ainda.');
  });
});

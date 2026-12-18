import { describe, expect, it } from 'vitest';
import { isTerminalMemberSituation } from './terminal-situation';

describe('isTerminalMemberSituation', () => {
  it('trata In Memoriam e desligado como situação sem acesso', () => {
    expect(isTerminalMemberSituation('falecido')).toBe(true);
    expect(isTerminalMemberSituation('desligado')).toBe(true);
  });

  it('mantém acesso para as demais situações', () => {
    expect(isTerminalMemberSituation('ativo')).toBe(false);
    expect(isTerminalMemberSituation(null)).toBe(false);
    expect(isTerminalMemberSituation(undefined)).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import type { Notification } from './notification.entity';
import { expiresAtAfterSeen } from './notification-retention';

const at = new Date('2026-12-21T12:00:00Z');
const quinze = new Date('2027-01-05T12:00:00Z');
const n = (over: Partial<Notification>) =>
  ({
    requiresAcknowledgement: false,
    acknowledgedAt: null,
    expiresAt: null,
    ...over,
  }) as Notification;

describe('expiresAtAfterSeen', () => {
  it('lida some 15 dias depois', () => {
    expect(expiresAtAfterSeen(n({ expiresAt: new Date('2027-01-20T00:00:00Z') }), at)).toEqual(
      quinze,
    );
    expect(expiresAtAfterSeen(n({}), at)).toEqual(quinze);
  });
  it('mantém prazo menor que já tinha', () => {
    const antes = new Date('2026-12-25T00:00:00Z');
    expect(expiresAtAfterSeen(n({ expiresAt: antes }), at)).toEqual(antes);
  });
  it('quem espera ciência mantém o prazo', () => {
    const prazo = new Date('2027-03-01T00:00:00Z');
    expect(expiresAtAfterSeen(n({ requiresAcknowledgement: true, expiresAt: prazo }), at)).toEqual(
      prazo,
    );
  });
});

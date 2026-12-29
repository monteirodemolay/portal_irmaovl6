import { describe, expect, it } from 'vitest';
import type { Notification } from '@vl6/domain';
import { acaoDoAviso, quandoChegou, separarNotificacoes } from './central-notificacoes';

const agora = new Date('2026-12-21T15:00:00Z');
const base: Notification = {
  id: 'n',
  tenantId: 't',
  destinatarioId: 'u',
  tipo: 'event',
  titulo: 'Título',
  mensagem: 'Texto',
  lida: false,
  readAt: null,
  canal: 'interno',
  link: null,
  priority: 'normal',
  important: false,
  archivedAt: null,
  requiresAcknowledgement: false,
  acknowledgedAt: null,
  expiresAt: null,
  actionLabel: null,
  dedupeKey: null,
  createdAt: new Date('2026-12-21T13:00:00Z'),
  updatedAt: agora,
  createdBy: 'system',
  updatedBy: 'system',
  deletedAt: null,
  status: 'active',
  ativo: true,
};
const n = (over: Partial<Notification>): Notification => ({ ...base, ...over });

describe('separarNotificacoes', () => {
  it('separa para confirmar, novas e já vistas', () => {
    const r = separarNotificacoes(
      [
        n({ id: 'ciencia', requiresAcknowledgement: true, lida: true }),
        n({ id: 'nova' }),
        n({ id: 'vista', lida: true, readAt: new Date('2026-12-20T10:00:00Z') }),
        n({ id: 'arquivada', archivedAt: agora }),
      ],
      agora,
    );
    expect(r.paraConfirmar.map((i) => i.id)).toEqual(['ciencia']);
    expect(r.novas.map((i) => i.id)).toEqual(['nova']);
    expect(r.vistas.map((i) => i.id)).toEqual(['vista']);
  });

  it('lida há mais de 15 dias não aparece', () => {
    const r = separarNotificacoes(
      [n({ id: 'velha', lida: true, readAt: new Date('2026-12-01T10:00:00Z') })],
      agora,
    );
    expect(r.vistas).toEqual([]);
  });

  it('aviso oficial ativo aparece em vigor só se não chegou como notificação', () => {
    const r = separarNotificacoes(
      [n({ id: 'x', tipo: 'announcement', dedupeKey: 'announcement:a1:user:u' })],
      agora,
      [
        { id: 'a1', titulo: 'Já notificado', descricao: '' },
        { id: 'a2', titulo: 'Mensalidade', descricao: 'Até o dia 20' },
      ],
    );
    expect(r.emVigor.map((a) => a.id)).toEqual(['a2']);
  });
});

describe('quandoChegou', () => {
  it('escreve o tempo em palavras', () => {
    expect(quandoChegou(new Date('2026-12-21T14:59:30Z'), agora)).toBe('agora');
    expect(quandoChegou(new Date('2026-12-21T14:55:00Z'), agora)).toBe('há 5 minutos');
    expect(quandoChegou(new Date('2026-12-21T13:00:00Z'), agora)).toBe('há 2 horas');
    expect(quandoChegou(new Date('2026-12-20T13:00:00Z'), agora)).toBe('ontem');
  });
});

describe('acaoDoAviso', () => {
  it('dá rótulo pelo destino e não aponta para a própria Central', () => {
    expect(acaoDoAviso({ link: '/agenda', actionLabel: null })).toEqual({
      href: '/portal/agenda',
      rotulo: 'Ver na Agenda',
    });
    expect(acaoDoAviso({ link: '/avisos', actionLabel: 'Estou ciente' })).toBeNull();
    expect(acaoDoAviso({ link: '/x', actionLabel: 'Moderar comentário' })?.rotulo).toBe(
      'Moderar comentário',
    );
  });
});

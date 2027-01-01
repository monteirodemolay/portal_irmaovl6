import { describe, expect, it } from 'vitest';
import { nomeDoArquivo, planejarBackup } from './plano-backup';

const COLECOES = ['members', 'news', 'auditLogs', 'notifications'];

describe('planejarBackup', () => {
  it('domingo faz a cópia completa, com auditoria e notificações só dos últimos 7 dias', () => {
    const domingo = new Date('2026-12-20T06:00:00Z');
    const plano = planejarBackup(COLECOES, domingo);
    expect(plano.tipo).toBe('completo');
    const porColecao = Object.fromEntries(plano.colecoes.map((c) => [c.colecao, c]));
    expect(porColecao.members!.desde).toBeNull();
    expect(porColecao.news!.desde).toBeNull();
    expect(porColecao.auditLogs!.campo).toBe('timestamp');
    expect(porColecao.auditLogs!.desde?.toISOString()).toBe('2026-12-13T06:00:00.000Z');
    expect(porColecao.notifications!.campo).toBe('createdAt');
    expect(porColecao.notifications!.desde?.toISOString()).toBe('2026-12-13T06:00:00.000Z');
  });

  it('nos outros dias copia só o que mudou nas últimas 26 horas', () => {
    const segunda = new Date('2026-12-21T06:00:00Z');
    const plano = planejarBackup(COLECOES, segunda);
    expect(plano.tipo).toBe('alteracoes');
    for (const item of plano.colecoes) {
      expect(item.desde?.toISOString()).toBe('2026-12-20T04:00:00.000Z');
    }
    expect(plano.colecoes.find((c) => c.colecao === 'members')!.campo).toBe('updatedAt');
  });

  it('usa a data certa dos registros sem updatedAt e leva inteira a coleção sem data', () => {
    const segunda = new Date('2026-12-21T06:00:00Z');
    const { colecoes } = planejarBackup(['legalDocumentAcceptances', 'businessStats'], segunda);
    expect(colecoes[0]).toMatchObject({ campo: 'aceitoEm', desde: expect.any(Date) });
    expect(colecoes[1]!.desde).toBeNull();
  });

  it('usa o dia de Brasília: sábado 23h em Brasília ainda é sábado', () => {
    const sabadoNoite = new Date('2026-12-20T02:00:00Z');
    expect(planejarBackup(COLECOES, sabadoNoite).tipo).toBe('alteracoes');
  });

  it('pedido manual força a cópia completa em qualquer dia', () => {
    const quarta = new Date('2026-12-23T06:00:00Z');
    expect(planejarBackup(COLECOES, quarta, true).tipo).toBe('completo');
  });

  it('nomeia o arquivo pelo tipo', () => {
    expect(nomeDoArquivo('completo', '2026-12-20')).toBe('backup-portal-2026-12-20.zip');
    expect(nomeDoArquivo('alteracoes', '2026-12-21')).toBe(
      'backup-portal-2026-12-21-alteracoes.zip',
    );
  });
});

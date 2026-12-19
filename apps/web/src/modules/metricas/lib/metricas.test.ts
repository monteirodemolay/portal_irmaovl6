import { describe, expect, it } from 'vitest';
import { lerAparelho } from '@/lib/audit/descrever-aparelho';
import { diaEHora, normalizarCaminho } from './colecoes';

describe('Métricas', () => {
  it('reconhece celular Android com Chrome', () => {
    expect(
      lerAparelho(
        'Mozilla/5.0 (Linux; Android 14; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36',
      ),
    ).toEqual({ tipo: 'Celular', sistema: 'Android', navegador: 'Chrome' });
  });

  it('separa robôs de pré-visualização', () => {
    expect(lerAparelho('WhatsApp/2.23').tipo).toBe('Robô');
  });

  it('troca identificadores longos por :id e tira parâmetros', () => {
    expect(normalizarCaminho('/admin/pessoas/irmaos/IUzw5g0Lw0lzf6kuAtDG?x=1')).toBe(
      '/admin/pessoas/irmaos/:id',
    );
    expect(normalizarCaminho('/noticias/almoco-sertanejo')).toBe('/noticias/almoco-sertanejo');
  });

  it('usa o horário de Brasília para o dia', () => {
    expect(diaEHora(new Date('2026-12-20T02:30:00Z'))).toMatchObject({ dia: '2026-12-19', hora: 23 });
  });
});

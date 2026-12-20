import { describe, expect, it } from 'vitest';
import { canalDoLink, nomeDaMarca } from './canais';

describe('Canais de contato', () => {
  it('reconhece WhatsApp com número, e-mail e telefone', () => {
    expect(canalDoLink('https://wa.me/5564992840747')).toBe('WhatsApp');
    expect(canalDoLink('https://api.whatsapp.com/send?phone=5564992840747')).toBe('WhatsApp');
    expect(canalDoLink('mailto:contato@exemplo.org')).toBe('E-mail');
    expect(canalDoLink('tel:+5564999999999')).toBe('Telefone');
  });

  it('não conta o botão de compartilhar nem links comuns', () => {
    expect(canalDoLink('https://wa.me/?text=Veja%20isto')).toBeNull();
    expect(canalDoLink('/inicio/contato')).toBeNull();
    expect(canalDoLink('https://instagram.com/lojavl6')).toBeNull();
  });
});

describe('Marca de origem', () => {
  it('usa o nome conhecido', () => {
    expect(nomeDaMarca('instagram')).toBe('Instagram');
    expect(nomeDaMarca('IG')).toBe('Instagram');
    expect(nomeDaMarca('zap')).toBe('WhatsApp');
    expect(nomeDaMarca('qr-code')).toBe('QR Code');
  });

  it('limpa marca desconhecida e recusa vazio', () => {
    expect(nomeDaMarca('Cartaz_da-Sessão')).toBe('Cartaz da sessao');
    expect(nomeDaMarca('<script>')).toBe('Script');
    expect(nomeDaMarca('!!!')).toBeNull();
    expect(nomeDaMarca(null)).toBeNull();
  });
});

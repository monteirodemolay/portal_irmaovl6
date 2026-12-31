import { describe, expect, it } from 'vitest';
import { linhaDaGestao, textoDoWhatsApp } from './texto-whatsapp';

const dados = {
  titulo: 'Reunião com as famílias',
  data: '2027-01-16T22:30:00.000Z',
  local: 'Templo',
  relato: 'Houve um jantar.',
  destaques: 'Noite de convivência',
  slug: 'reuniao-com-as-familias',
  noSite: true,
  gestao: 'Gestão 2026/2027',
};

describe('texto do WhatsApp', () => {
  it('segue o modelo da Loja', () => {
    const texto = textoDoWhatsApp(dados);
    expect(texto).toMatch(
      /^🔺 \*Reunião com as famílias\* 🔺\n🗓️ 16 de janeiro de 2027.* 19:30\n📍 Templo\n\nHouve um jantar\.\n\n✨ Noite de convivência\n\n📸 /,
    );
    expect(texto).toContain('https://www.vl6.com.br/noticias/reuniao-com-as-familias');
    expect(texto).toMatch(/Gestão 2026\/2027: Fortalecendo Laços, Construindo o Futuro$/);
  });
  it('não promete link do Site quando a notícia não sai lá', () => {
    expect(textoDoWhatsApp({ ...dados, noSite: false })).not.toContain('vl6.com.br');
    expect(textoDoWhatsApp({ ...dados, slug: null })).not.toContain('📸');
  });
  it('não repete o lema em outra Gestão', () => {
    expect(linhaDaGestao('Gestão 2027/28')).toBe('Gestão 2027/2028');
    expect(linhaDaGestao(null)).toBeNull();
  });
});

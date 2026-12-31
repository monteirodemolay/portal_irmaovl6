import { describe, expect, it } from 'vitest';
import {
  lerRelato,
  montarRelato,
  textoDoRelato,
  textoParaHtml,
  trocarFotosDaNoticia,
  urlsDaGaleria,
} from './relato';

const GALERIA =
  '<div data-news-gallery="true">\n<figure><img src="https://x.com/a.jpg?a=1&amp;b=2" alt="" loading="lazy" /></figure>\n</div>';

describe('relato: texto comum e HTML da notícia', () => {
  it('ida e volta não perde parágrafos, quebras nem sinais', () => {
    const texto = 'Primeiro & "segundo" <teste>\nlinha dois\n\nOutro parágrafo';
    const lido = lerRelato(montarRelato(texto, GALERIA, false));
    expect(lido).toEqual({ texto, galeria: GALERIA, formatado: false });
  });
  it('não deixa entrar código escrito no texto', () => {
    expect(textoParaHtml('<script>x</script>')).toBe('<p>&lt;script&gt;x&lt;/script&gt;</p>');
  });
  it('relato com formatação volta intacto', () => {
    const html = '<p>Veja o <a href="https://x.com">convite</a></p>';
    const lido = lerRelato(`${html}\n${GALERIA}`);
    expect(lido.formatado).toBe(true);
    expect(montarRelato(lido.texto, lido.galeria, true)).toBe(`${html}\n${GALERIA}`);
    expect(textoDoRelato(html)).toBe('Veja o convite');
  });
  it('troca só as fotos do acontecimento e conserva as outras', () => {
    const html = `<p>Oi</p>\n${GALERIA}`;
    const com = trocarFotosDaNoticia(html, ['https://w/1', 'https://w/2'], ['https://w/2']);
    expect(urlsDaGaleria(com)).toEqual(['https://w/2', 'https://x.com/a.jpg?a=1&b=2']);
    const sem = trocarFotosDaNoticia(com, ['https://w/1', 'https://w/2'], []);
    expect(urlsDaGaleria(sem)).toEqual(['https://x.com/a.jpg?a=1&b=2']);
    expect(lerRelato(sem).texto).toBe('Oi');
  });
  it('relato vazio não vira parágrafo', () => {
    expect(montarRelato('  \n\n ', '', false)).toBe('');
    expect(lerRelato('')).toEqual({ texto: '', galeria: '', formatado: false });
  });
});

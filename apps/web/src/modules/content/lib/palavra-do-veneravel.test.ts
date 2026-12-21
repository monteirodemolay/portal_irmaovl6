import { describe, expect, it } from 'vitest';
import type { News } from '@vl6/domain';
import {
  buildPalavraDoVeneravelHtml,
  parsePalavraDoVeneravelHtml,
  isPalavraDoVeneravel,
  palavraDoVeneravelSlug,
  palavraDoVeneravelTitulo,
  splitPalavraENoticias,
} from './palavra-do-veneravel';

function item(partial: Partial<News>): News {
  return {
    categoria: 'Notícias VL6',
    titulo: 'Matéria',
    slug: 'materia',
    ...partial,
  } as News;
}

describe('isPalavraDoVeneravel', () => {
  it('reconhece pela categoria própria', () => {
    expect(
      isPalavraDoVeneravel(item({ categoria: 'Palavra do Venerável', titulo: 'Tema' })),
    ).toBe(true);
  });

  it('reconhece registros antigos pelo título ou pelo slug', () => {
    expect(
      isPalavraDoVeneravel(item({ titulo: 'Palavra do Venerável - 14/12/2026' })),
    ).toBe(true);
    expect(isPalavraDoVeneravel(item({ slug: 'palavra-do-veneravel-14-12-2026' }))).toBe(
      true,
    );
  });

  it('não confunde notícia comum com a Palavra', () => {
    expect(isPalavraDoVeneravel(item({ titulo: 'Sessão solene reúne Irmãos' }))).toBe(
      false,
    );
  });
});

describe('splitPalavraENoticias', () => {
  it('separa as editorias sem perder nenhum item', () => {
    const { palavra, noticias } = splitPalavraENoticias([
      item({ titulo: 'Palavra do Venerável - 14/12/2026' }),
      item({ titulo: 'Confraternização 2026' }),
      item({ categoria: 'Palavra do Venerável', titulo: 'Outra palavra' }),
    ]);
    expect(palavra).toHaveLength(2);
    expect(noticias).toHaveLength(1);
    expect(noticias[0]?.titulo).toBe('Confraternização 2026');
  });
});

describe('buildPalavraDoVeneravelHtml', () => {
  it('monta sempre o mesmo padrão: tema, subtítulo, saudação, parágrafos e assinatura', () => {
    const html = buildPalavraDoVeneravelHtml({
      tema: 'O que levaremos para o próximo ano?',
      subtitulo: 'Uma reflexão sobre o ano que passou',
      texto: 'Primeiro parágrafo.\n\nSegundo parágrafo.',
      veneravelNome: 'Dino Moraes de Sousa',
      gestaoNome: '2026/2027',
    });
    expect(html).toContain('<p><strong>O QUE LEVAREMOS PARA O PRÓXIMO ANO?</strong></p>');
    expect(html).toContain('<p><em>Uma reflexão sobre o ano que passou</em></p>');
    expect(html).toContain('<p>Meus queridos Irmãos,</p>');
    expect(html).toContain('<p>Primeiro parágrafo.</p>');
    expect(html).toContain('<p>Segundo parágrafo.</p>');
    expect(html).toContain('<strong>Dino Moraes de Sousa</strong>');
    expect(html).toContain('Gestão 2026/2027');
    expect(html).toContain('Fortalecendo Laços, Construindo o Futuro.');
  });

  it('não duplica a saudação e escapa HTML do texto', () => {
    const html = buildPalavraDoVeneravelHtml({
      tema: 'Tema',
      subtitulo: null,
      texto: 'Meus queridos Irmãos,\n\nTexto com <script>alert(1)</script>.',
      veneravelNome: 'Dino Moraes de Sousa',
      gestaoNome: null,
    });
    expect(html.match(/Meus queridos Irmãos,/g)).toHaveLength(1);
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });
});

describe('negrito e colagens na Palavra', () => {
  it('asteriscos viram negrito, saudação do autor fica e assinatura colada sai', () => {
    const html = buildPalavraDoVeneravelHtml({
      tema: 'Tema',
      subtitulo: null,
      texto:
        'Meus queridos Irmãos e amigos,\n\nUm trecho **forte** e *outro*.\n\n**Dino Moraes de Sousa**\nVenerável Mestre\nLoja Maçônica Verdadeira Luz nº 06\n\n*Fortalecendo Laços, Construindo o Futuro.*',
      veneravelNome: 'Dino Moraes de Sousa',
      gestaoNome: '2026/2027',
    });
    expect(html).not.toContain('<p>Meus queridos Irmãos,</p>');
    expect(html).toContain('<p>Meus queridos Irmãos e amigos,</p>');
    expect(html).toContain('Um trecho <strong>forte</strong> e <strong>outro</strong>.');
    expect(html.match(/Dino Moraes de Sousa/g)).toHaveLength(1);
    expect(html.match(/Fortalecendo Laços/g)).toHaveLength(1);
    expect(parsePalavraDoVeneravelHtml(html).texto).toContain('Um trecho **forte** e **outro**.');
  });
});

describe('título e slug', () => {
  it('seguem o padrão de hoje', () => {
    // Meio-dia: a data é formatada no fuso de Brasília; meia-noite local
    // num servidor em UTC caía no dia anterior.
    const data = new Date(2026, 11, 14, 12);
    expect(palavraDoVeneravelTitulo(data)).toBe('Palavra do Venerável - 14/12/2026');
    expect(palavraDoVeneravelSlug(data)).toBe('palavra-do-veneravel-14-12-2026');
  });
});

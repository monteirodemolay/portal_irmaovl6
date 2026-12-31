import { describe, expect, it } from 'vitest';
import {
  editorialInGestaoPeriod,
  gestaoSlug,
  mapLegacyWixPath,
  palavraPresentation,
  palavraTituloPadrao,
  publicAssunto,
  publicVideoUrl,
  publicWixPhotoUrl,
  sanitizePublicHtml,
  selectPublicAgenda,
  selectPublicEditorial,
  selectPublicGallery,
} from './public-home';

const base = {
  titulo: 'Matéria',
  subtitulo: null,
  slug: 'materia',
  imagemCapaUrl: 'https://exemplo.com/capa.jpg',
  conteudoHtml: '<p>Texto</p>',
  conteudoPublicoHtml: null,
  categoria: 'Notícias',
  publicado: true,
  dataPublicacao: new Date('2026-12-15T12:00:00Z'),
  deletedAt: null,
  wixPostUrl: null,
};

describe('página pública pelo Portal — lista branca', () => {
  it('separa Notícias e Palavra e inclui importadas do Wix', () => {
    const { noticias, palavras } = selectPublicEditorial([
      base,
      { ...base, slug: 'importada', categoria: 'Notícias VL6' },
      {
        ...base,
        slug: 'palavra-do-veneravel-14-12-2026',
        titulo: 'Palavra do Venerável - 14/12/2026',
        categoria: '',
      },
      { ...base, slug: 'interna', categoria: 'Avisos internos' },
      { ...base, slug: 'rascunho', publicado: false },
    ]);
    expect(noticias.map((item) => item.slug)).toEqual(['materia', 'importada']);
    expect(palavras).toHaveLength(1);
    expect(palavras[0]?.href).toBe('/inicio/palavra-do-veneravel/palavra-do-veneravel-14-12-2026');
    expect(Object.keys(noticias[0]!).sort()).toEqual(
      [
        'assunto',
        'categoria',
        'dataPublicacao',
        'excerpt',
        'href',
        'imagemCapaUrl',
        'legacyWixUrl',
        'slug',
        'subtitulo',
        'titulo',
        'videoUrl',
      ].sort(),
    );
  });

  it('agenda só pública e sem Sessão; galeria só pública e publicada', () => {
    const now = new Date('2026-12-15T12:00:00Z');
    const agenda = selectPublicAgenda(
      [
        {
          titulo: 'Aberto',
          descricao: null,
          local: 'Templo',
          dataInicio: new Date('2026-12-20T12:00:00Z'),
          nivelAcesso: 'publico',
          tipo: 'evento',
        },
        {
          titulo: 'Sessão',
          descricao: null,
          local: 'Templo',
          dataInicio: new Date('2026-12-21T12:00:00Z'),
          nivelAcesso: 'publico',
          tipo: 'sessao',
        },
        {
          titulo: 'Interno',
          descricao: null,
          local: 'Templo',
          dataInicio: new Date('2026-12-22T12:00:00Z'),
          nivelAcesso: 'irmaos',
          tipo: 'evento',
        },
      ],
      now,
    );
    expect(agenda.map((item) => item.titulo)).toEqual(['Aberto']);

    const galeria = selectPublicGallery([
      {
        id: '1',
        mediaType: 'foto',
        caption: null,
        altText: null,
        accessLevel: 'publico',
        publicacaoStatus: 'publicado',
      },
      {
        id: '2',
        mediaType: 'foto',
        caption: null,
        altText: null,
        accessLevel: 'irmaos',
        publicacaoStatus: 'publicado',
      },
      {
        id: '3',
        mediaType: 'foto',
        caption: null,
        altText: null,
        accessLevel: 'publico',
        publicacaoStatus: 'rascunho',
      },
    ]);
    expect(galeria.map((item) => item.id)).toEqual(['1']);
  });

  it('assunto, vídeo e foto oficial só de fonte pública', () => {
    expect(publicAssunto('Pizza DeMolay reúne a família', '')).toBe('Juventude');
    expect(publicAssunto('Sessão de filiação', '')).toBe('Sessões');
    expect(publicAssunto('Registro da semana', '')).toBe('Notícias');
    expect(
      publicVideoUrl('<p><a href="https://www.instagram.com/reel/ABC123/">Reels</a></p>'),
    ).toBe('https://www.instagram.com/reel/ABC123');
    expect(publicVideoUrl('<p>Sem vídeo</p>')).toBeNull();
    expect(publicWixPhotoUrl('https://static.wixstatic.com/media/foto.jpg')).toBe(
      'https://static.wixstatic.com/media/foto.jpg',
    );
    expect(publicWixPhotoUrl('https://exemplo.com/foto.jpg')).toBeNull();
    expect(publicWixPhotoUrl(null)).toBeNull();
  });

  it('Palavra: apresentação única, sem resumo colado nem repetições', () => {
    const html =
      '<div><p><span><strong><span>O QUE LEVAREMOS?</span></strong></span></p></div>' +
      '<div><p><span><em><span>Uma reflexão sobre o ano</span></em></span></p></div>' +
      '<div type="empty-line"></div><p>Meus queridos Irmãos,</p><p>Texto inteiro.</p>' +
      '<p><strong>Dino Moraes de Sousa</strong></p><p>Venerável Mestre</p>' +
      '<p>Loja Maçônica Verdadeira Luz nº 06</p><p>Gestão 2026/2027</p>' +
      '<div data-news-gallery="true"><figure><img src="https://static.wixstatic.com/capa.jpg" /></figure></div>' +
      '<p><em>Fonte original: <a href="https://www.vl6.com.br/post/x">x</a>.</em></p>';
    const apresentacao = palavraPresentation(html);
    expect(apresentacao.tema).toBe('O QUE LEVAREMOS?');
    expect(apresentacao.subtitulo).toBe('Uma reflexão sobre o ano');
    expect(apresentacao.corpoHtml).toContain('Meus queridos Irmãos,');
    expect(apresentacao.corpoHtml).not.toContain('O QUE LEVAREMOS?');
    expect(apresentacao.corpoHtml).not.toContain('Fonte original');
    expect(apresentacao.corpoHtml).not.toContain('Dino Moraes de Sousa');
    expect(apresentacao.assinaturaGuardada).toEqual({
      veneravelNome: 'Dino Moraes de Sousa',
      gestaoNome: 'Gestão 2026/2027',
    });

    const { palavras } = selectPublicEditorial([
      {
        ...base,
        slug: 'palavra-do-veneravel-14-12-2026',
        titulo: 'Palavra do Venerável - 14/12/2026',
        categoria: 'Palavra do Venerável',
        subtitulo:
          'O QUE LEVAREMOS?Uma reflexão colada sem espaços que continua por muitas linhas repetindo o começo inteiro do texto guardado sem necessidade nenhuma para quem lê a página pública da Loja',
        conteudoHtml: html,
      },
    ]);
    expect(palavras[0]?.titulo).toBe('O que levaremos?');
    expect(palavras[0]?.subtitulo).toBe('Uma reflexão sobre o ano');
    expect(palavras[0]?.excerpt).toBe('Uma reflexão sobre o ano');
  });

  it('Palavra de 21/12: negrito por asteriscos e sem saudação nem assinatura em dobro', () => {
    const html =
      '<p><strong>A LUZ</strong></p><p>Meus queridos Irmãos,</p><p>Meus queridos Irmãos e amigos,</p>' +
      '<p>"**Uma frase forte.**"</p><p>Um forte e fraterno abraço!</p>' +
      '<p>**Dino Moraes de Sousa**<br />Venerável Mestre<br />Loja Maçônica Verdadeira Luz nº 06<br />Rio Verde – Goiás | Gestão 2026/2027</p>' +
      '<p>*Fortalecendo Laços, Construindo o Futuro.*</p>' +
      '<p><strong>Dino Moraes de Sousa</strong><br />Venerável Mestre<br />Loja Maçônica Verdadeira Luz nº 06<br />Gestão 2026/2027<br /><em>“Fortalecendo Laços, Construindo o Futuro.”</em></p>';
    const apresentacao = palavraPresentation(html);
    expect(apresentacao.corpoHtml).toContain('<strong>Uma frase forte.</strong>');
    expect(apresentacao.corpoHtml).not.toContain('*');
    expect(apresentacao.corpoHtml).not.toContain('<p>Meus queridos Irmãos,</p>');
    expect(apresentacao.corpoHtml).toContain('Meus queridos Irmãos e amigos,');
    expect(apresentacao.corpoHtml).not.toContain('Dino Moraes de Sousa');
    expect(apresentacao.corpoHtml).not.toContain('Fortalecendo');
    expect(apresentacao.corpoHtml).toContain('Um forte e fraterno abraço!');
  });

  it('Gestão: endereço pelo ano e matérias só do período do cadastro', () => {
    expect(gestaoSlug('2026/2027')).toBe('2026-2027');
    expect(gestaoSlug('Gestão 2025/2026')).toBe('2025-2026');
    expect(gestaoSlug('Sem ano', '2024-06-01T00:00:00.000Z')).toBe('2024');
    const { noticias } = selectPublicEditorial([
      { ...base, slug: 'dentro', dataPublicacao: new Date('2026-12-15T12:00:00Z') },
      { ...base, slug: 'antes', dataPublicacao: new Date('2025-01-10T12:00:00Z') },
      { ...base, slug: 'depois', dataPublicacao: new Date('2028-01-10T12:00:00Z') },
    ]);
    expect(
      editorialInGestaoPeriod(noticias, '2026-06-01T00:00:00.000Z', '2027-06-30T23:59:59.000Z').map(
        (item) => item.slug,
      ),
    ).toEqual(['dentro']);
  });

  it('sanitiza HTML e mapeia endereços legados do Wix', () => {
    expect(sanitizePublicHtml('<p onclick="x()">Oi</p><script>alert(1)</script>')).toBe(
      '<p>Oi</p>',
    );
    expect(mapLegacyWixPath('/')).toBe('/inicio');
    expect(mapLegacyWixPath('/amaconaria')).toBe('/inicio/a-maconaria');
    expect(mapLegacyWixPath('/historia')).toBe('/inicio/historia');
    expect(mapLegacyWixPath('/exveneraveis')).toBe('/inicio/gestoes#galeria-de-honra');
    expect(mapLegacyWixPath('/contact-5')).toBe('/inicio/contato');
    expect(mapLegacyWixPath('/blog/categories/notícias')).toBe('/inicio/noticias');
    expect(mapLegacyWixPath('/post/palavra-do-venerável-14-12-2026')).toBe(
      '/inicio/palavra-do-veneravel/palavra-do-venerável-14-12-2026',
    );
    expect(mapLegacyWixPath('/post/confraternização-2026')).toBe(
      '/inicio/noticias/confraternização-2026',
    );
    expect(mapLegacyWixPath('/pagina-desconhecida')).toBeNull();
  });

  it('título da Palavra no padrão do português, sem data no título', () => {
    expect(palavraTituloPadrao('7 DE SETEMBRO – INDEPENDÊNCIA, LIBERDADE E RESPONSABILIDADE')).toBe(
      '7 de setembro – Independência, liberdade e responsabilidade',
    );
    expect(palavraTituloPadrao('Quando novos Irmãos chegam, nossa responsabilidade aumenta')).toBe(
      'Quando novos Irmãos chegam, nossa responsabilidade aumenta',
    );
    expect(palavraTituloPadrao('Ser Pai em Tempos de Mudança')).toBe(
      'Ser Pai em tempos de mudança',
    );
    expect(palavraTituloPadrao('Palavra do Venerável - 03/08/2026')).toBe('Palavra do Venerável');
    expect(palavraTituloPadrao('O QUE LEVAREMOS PARA O PRÓXIMO ANO?')).toBe(
      'O que levaremos para o próximo ano?',
    );
  });
});

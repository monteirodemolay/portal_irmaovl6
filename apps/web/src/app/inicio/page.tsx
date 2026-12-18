import Link from 'next/link';
import { loadMaterias, loadSiteConteudo } from '@/modules/public-site/lib/load-site';
import { calcularProximaSessao } from '@/modules/public-site/lib/site-content';
import { SiteShell } from '@/modules/public-site/components/site-shell';
import {
  dataCurta,
  EntidadeCard,
  Eyebrow,
  H2,
  hrefMateria,
  NewsCard,
} from '@/modules/public-site/components/parts';

export const revalidate = 600;

/**
 * Início do site público (visual aprovado em 16/12/2026). Tudo vem do Wix:
 * textos e chamadas da coleção SitePublico, notícias e Palavra do Blog.
 */
export default async function SiteInicioPage() {
  const [conteudo, noticias, palavras] = await Promise.all([
    loadSiteConteudo(),
    loadMaterias('Notícias', 3),
    loadMaterias('Palavra do Venerável', 1),
  ]);
  const { inicio, gestao } = conteudo;
  const sessao = calcularProximaSessao(inicio.sessao);
  const palavra = palavras.itens[0] ?? null;
  const veneravel = gestao.cargos.find((c) => /vener[aá]vel/i.test(c.cargo));
  const vigilantes = gestao.cargos.filter((c) => /vigilante/i.test(c.cargo));
  const fotos = inicio.instagram.posts;

  return (
    <SiteShell conteudo={conteudo}>
      <section className="wrap sec">
        <div className="g2">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22, minWidth: 0 }}>
            <span className="eyebrow rise">{inicio.heroEtiqueta}</span>
            <h1 className="h1 rise d1">{inicio.heroTitulo}</h1>
            <div className="bar-gold grow" />
            <p className="lead rise d2" style={{ maxWidth: 520 }}>
              {inicio.heroTexto}
            </p>
            <div className="stack rise d3">
              <Link href="/inicio/historia" className="btn solid">
                Conheça a nossa história
              </Link>
              <Link href="/inicio/contato" className="btn">
                Fale com a Loja
              </Link>
            </div>
          </div>
          <div className="hero-pic">
            <div className="hero-frame">
              <img
                src={inicio.heroImagemUrl || '/inicio/fachada-templo.webp'}
                alt="Fachada do Templo Maçônico Ivan Damasceno"
              />
            </div>
            <div className="next rise d3">
              <div style={{ minWidth: 0 }}>
                <Eyebrow>Próxima sessão</Eyebrow>
                <b>
                  {sessao.rotulo} · {sessao.hora.replace(':00', 'h')}
                </b>
              </div>
              <div
                className="count"
                aria-label={sessao.dias === 0 ? 'Hoje' : `Faltam ${sessao.dias} dias`}
              >
                {sessao.dias === 0 ? (
                  <strong>HOJE</strong>
                ) : (
                  <>
                    <strong>{sessao.dias}</strong>
                    <small>{sessao.dias === 1 ? 'DIA' : 'DIAS'}</small>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {inicio.numeros.length ? (
        <section className="stats">
          <div className="wrap g4 two">
            {inicio.numeros.map((n) => (
              <div key={n.rotulo + n.valor} className="stat">
                <b>{n.valor}</b>
                <span>{n.rotulo}</span>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="wrap sec">
        <div className="sec-head">
          <div>
            <Eyebrow>Notícias</Eyebrow>
            <H2>Acontece na Verdadeira Luz</H2>
          </div>
          <Link href="/inicio/noticias" className="more">
            Todas as notícias →
          </Link>
        </div>
        {noticias.itens.length ? (
          <div className="rail">
            {noticias.itens.map((item) => (
              <NewsCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <p className="lead">As notícias estarão aqui em instantes.</p>
        )}
      </section>

      <section className="dark">
        <div className="wrap sec g2">
          <img
            src="/inicio/banner-palavra-do-veneravel.webp"
            alt="Palavra do Venerável"
            style={{ width: '100%', borderRadius: 14, minWidth: 0 }}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
            <Eyebrow light>Palavra do Venerável · toda semana</Eyebrow>
            <p className="quote">“{inicio.palavraChamada}”</p>
            {veneravel ? (
              <span style={{ fontSize: 15 }}>
                {veneravel.nome} · {veneravel.cargo}
              </span>
            ) : null}
            <div className="stack">
              {palavra ? (
                <Link href={hrefMateria(palavra)} className="btn gold">
                  Ler a mensagem de {dataCurta(palavra.dataPublicacao).slice(0, 5)}
                </Link>
              ) : null}
              <Link href="/inicio/palavra-do-veneravel" className="btn ghost-light">
                Todas as mensagens
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="wrap sec">
        <div style={{ marginBottom: 26 }}>
          <Eyebrow>Conheça</Eyebrow>
          <H2>A Loja e a Maçonaria</H2>
        </div>
        <div className="g4">
          {[
            ['A Maçonaria', 'O que é, de onde vem e o que busca.', '/inicio/a-maconaria'],
            ['Nossa História', 'De 1947 aos dias de hoje.', '/inicio/historia'],
            ['Linha do Tempo', 'Os marcos da Loja, ano a ano.', '/inicio/linha-do-tempo'],
            ['Ex-Veneráveis', 'Quem conduziu a Oficina.', '/inicio/ex-veneraveis'],
          ].map(([t, d, h]) => (
            <Link key={h} href={h!} className="tile lift">
              <b>{t}</b>
              <span>{d}</span>
              <em>Ler →</em>
            </Link>
          ))}
        </div>
      </section>

      {conteudo.entidades.itens.length ? (
        <section className="wrap sec" style={{ paddingTop: 0 }}>
          <div className="sec-head">
            <div>
              <Eyebrow>Entidades paramaçônicas</Eyebrow>
              <H2>Família Verdadeira Luz</H2>
            </div>
            <Link href="/inicio/entidades" className="more">
              Conheça →
            </Link>
          </div>
          <div className="g3">
            {conteudo.entidades.itens.map((e) => (
              <EntidadeCard key={e.nome} entidade={e} />
            ))}
          </div>
        </section>
      ) : null}

      {fotos.length && inicio.instagram.usuario ? (
        <section className="sec ig">
          <div className="wrap sec-head" style={{ borderBottom: 0, marginBottom: 26 }}>
            <div>
              <Eyebrow>Instagram</Eyebrow>
              <H2>Acompanhe a @{inicio.instagram.usuario}</H2>
            </div>
            <a
              href={`https://www.instagram.com/${inicio.instagram.usuario}`}
              rel="noopener"
              target="_blank"
              className="btn solid"
            >
              Seguir
            </a>
          </div>
          <div className="marq">
            {[...fotos, ...fotos].map((post, i) => (
              <a
                key={i}
                href={post.link || `https://www.instagram.com/${inicio.instagram.usuario}`}
                rel="noopener"
                target="_blank"
                aria-hidden={i >= fotos.length ? true : undefined}
                tabIndex={i >= fotos.length ? -1 : undefined}
              >
                <img
                  src={post.imagemUrl}
                  alt={post.legenda || `Publicação da @${inicio.instagram.usuario}`}
                  loading="lazy"
                />
              </a>
            ))}
          </div>
        </section>
      ) : null}

      <section style={{ background: 'var(--sand)' }}>
        <div className="wrap sec g2">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
            <Eyebrow>{gestao.nome}</Eyebrow>
            {gestao.lema ? <H2>“{gestao.lema}”</H2> : null}
            {veneravel ? (
              <p style={{ margin: 0, lineHeight: 1.7, color: 'var(--muted)' }}>
                Sob a condução do {veneravel.cargo} {veneravel.nome}
                {vigilantes.length
                  ? `, ao lado do ${vigilantes.map((v) => `${v.cargo} ${v.nome}`).join(' e do ')}`
                  : ''}
                .
              </p>
            ) : null}
            <Link href="/inicio/gestao" className="more">
              Conheça a Gestão →
            </Link>
          </div>
          <div className="logos">
            <img
              src="/inicio/selo-gestao-2026-2027.webp"
              alt={`Selo da ${gestao.nome}`}
              style={{ width: '26%', maxWidth: 150 }}
            />
            <img
              src="/inicio/brasao-loja-grande.webp"
              alt="Brasão da Loja"
              style={{ width: '40%', maxWidth: 230 }}
            />
            <img
              src="/inicio/fraternidade-feminina.webp"
              alt="Fraternidade Feminina Verdadeira Luz"
              style={{ width: '24%', maxWidth: 140 }}
            />
          </div>
        </div>
      </section>
    </SiteShell>
  );
}

import Link from 'next/link';
import { GESTAO_LEMA } from '../lib/institutional-content';
import { palavraPresentation, type PublicEditorialItem } from '../lib/public-home';
import { PublicNewsBrowser, PublicNewsCard } from './public-news-pager';
import { PublicShare } from './public-share';
import { PublicPalavraArchive } from './public-palavra-archive';
import { formatPublicDate, PublicPageHeader } from './public-shell';

function seloData(iso: string | null): { dia: string; mes: string } {
  if (!iso) return { dia: '—', mes: '' };
  const data = new Date(iso);
  return {
    dia: new Intl.DateTimeFormat('pt-BR', { day: '2-digit', timeZone: 'America/Sao_Paulo' }).format(data),
    mes: new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'America/Sao_Paulo' })
      .format(data)
      .replace('.', ''),
  };
}

function tempoLeitura(html: string): number {
  const palavras = html.replace(/<[^>]*>/g, ' ').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(palavras / 200));
}

/** Lista de Notícias no modelo: cabeçalho, filtros, destaque e grade. */
export function PublicEditorialList({
  titulo,
  descricao,
  items,
  legacyUrl,
  legacyLabel,
}: {
  titulo: string;
  descricao: string;
  items: PublicEditorialItem[];
  legacyUrl: string;
  legacyLabel: string;
}) {
  return (
    <>
      <PublicPageHeader
        crumb={titulo}
        eyebrow="Acontece na Verdadeira Luz"
        titulo={titulo}
        resumo={descricao}
      />
      <section className="vl6-sec" style={{ paddingTop: 56 }}>
        <div className="vl6-wrap">
          {items.length === 0 ? (
            <p className="vl6-lead">
              Nada para mostrar neste momento. O arquivo continua no{' '}
              <a href={legacyUrl} target="_blank" rel="noreferrer" className="font-bold underline">
                {legacyLabel}
              </a>
              .
            </p>
          ) : (
            <PublicNewsBrowser items={items} />
          )}
        </div>
      </section>
    </>
  );
}

/** Palavra do Venerável no modelo: destaque azul e arquivo com selo de data. */
export function PublicPalavraList({
  items,
  veneravelNome,
  legacyUrl,
}: {
  items: PublicEditorialItem[];
  veneravelNome: string | null;
  legacyUrl: string;
}) {
  const [destaque, ...anteriores] = items;
  return (
    <>
      <PublicPageHeader
        crumb="Palavra do Venerável"
        eyebrow="Toda semana"
        titulo="Palavra do Venerável"
resumo="Reflexão, orientação e fraternidade, toda semana, com as mensagens anteriores guardadas em arquivo próprio, sem misturar com Notícias."
      />
      <section className="vl6-sec" style={{ paddingTop: 56 }}>
        <div className="vl6-wrap">
          {!destaque ? (
            <p className="vl6-lead">
              Nada para mostrar neste momento. O arquivo continua no{' '}
              <a href={legacyUrl} target="_blank" rel="noreferrer" className="font-bold underline">
                site atual
              </a>
              .
            </p>
          ) : (
            <>
              <article className="vl6-azul vl6-c2 overflow-hidden rounded-2xl" style={{ gap: 0 }}>
                <img
                  src={destaque.imagemCapaUrl ?? '/inicio/banner-palavra-do-veneravel.webp'}
                  alt="Palavra do Venerável"
                  width={1000}
                  height={580}
                  className="h-full w-full object-contain"
                  style={{ minHeight: 300, background: '#0e1a3c' }}
                />
                <div className="p-8 sm:p-12">
                  <p className="vl6-eyebrow">
                    Mais recente · {formatPublicDate(destaque.dataPublicacao)}
                  </p>
                  <h2 className="vl6-h2">{destaque.titulo}</h2>
                  {destaque.excerpt && (
                    <p className="mt-5 line-clamp-4 text-[17px] leading-relaxed text-[#e8e2d2]">
                      {destaque.excerpt}
                    </p>
                  )}
                  <div className="vl6-stackM mt-8 flex flex-wrap gap-3">
                    <Link href={destaque.href} className="vl6-btn vl6-btn-gold">
                      Ler a mensagem
                    </Link>
                    {destaque.videoUrl && (
                      <a
                        href={destaque.videoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="vl6-btn"
                        style={{ background: 'transparent', borderColor: '#e3c57a', color: '#e3c57a' }}
                      >
                        Ver o vídeo
                      </a>
                    )}
                  </div>
                </div>
              </article>

              <PublicPalavraArchive items={anteriores} veneravelNome={veneravelNome} />

              <div
                className="mt-16 flex flex-wrap items-center justify-between gap-5 rounded-2xl p-8"
                style={{ background: '#ece6d6' }}
              >
                <div>
                  <p className="vl6-eyebrow">Toda semana</p>
                  <p className="vl6-h3 mt-2">Receba a Palavra toda semana</p>
                </div>
                <a
                  href="https://www.instagram.com/lojavl6"
                  target="_blank"
                  rel="noreferrer"
                  className="vl6-btn"
                >
                  Seguir no Instagram
                </a>
              </div>
            </>
          )}
        </div>
      </section>
    </>
  );
}

/** Leitura de uma matéria ou Palavra, no modelo de Matéria do Claude. */
export function PublicEditorialDetail({
  item,
  conteudoHtml,
  voltarHref,
  voltarLabel,
  relacionadas = [],
  assinatura = null,
}: {
  item: PublicEditorialItem;
  conteudoHtml: string;
  voltarHref: string;
  voltarLabel: string;
  relacionadas?: PublicEditorialItem[];
  /** Assinatura do cadastro da Gestão: Venerável e nome da Gestão. */
  assinatura?: { veneravelNome: string; gestaoNome: string | null } | null;
}) {
  const ehPalavra = item.categoria === 'Palavra do Venerável';
  const apresentacao = ehPalavra ? palavraPresentation(conteudoHtml) : null;
  const corpoHtml = apresentacao?.corpoHtml ?? conteudoHtml;
  const galeria = Array.from(
    new Set(
      Array.from(conteudoHtml.matchAll(/<img\b[^>]*\bsrc=["'](https:\/\/[^"']+)["']/gi)).map(
        (match) => match[1]!,
      ),
    ),
  ).slice(0, 12);
  return (
    <>
      <section className="vl6-head" style={{ paddingBottom: 40 }}>
        <div className="vl6-wrap" style={{ maxWidth: 980 }}>
          <p className="vl6-crumb">
            <Link href="/inicio">Início</Link> › <Link href={voltarHref}>{voltarLabel}</Link>
          </p>
          <p className="vl6-eyebrow">
            {ehPalavra ? 'Palavra do Venerável' : item.assunto} ·{' '}
            {formatPublicDate(item.dataPublicacao)} · {tempoLeitura(conteudoHtml)} min de leitura
          </p>
          <h1 className="vl6-h1" style={{ fontSize: 'clamp(36px, 5vw, 54px)' }}>
            {item.titulo}
          </h1>
          {(apresentacao?.subtitulo ?? item.subtitulo) && (
            <p
              className="mt-6 text-[23px] italic leading-relaxed text-[#4a4c5c]"
              style={{ fontFamily: "var(--font-publico-serif), 'Cormorant Garamond', serif" }}
            >
              {apresentacao?.subtitulo ?? item.subtitulo}
            </p>
          )}
          <div className="mt-8 flex flex-wrap items-center justify-between gap-5 border-y border-[#ddd5c2] py-5">
            {!ehPalavra && (
              <span className="text-[15px] text-[#4a4c5c]">
                Por <strong className="text-[#13234f]">Redação</strong>
              </span>
            )}
            <PublicShare path={item.href} titulo={item.titulo} />
          </div>
        </div>
      </section>

      <section style={{ paddingBlock: 48 }}>
        <div className="vl6-wrap" style={{ maxWidth: 980 }}>
          {item.imagemCapaUrl && (
            <figure style={{ margin: '0 0 40px' }}>
              <img
                src={item.imagemCapaUrl}
                alt=""
                width={1200}
                height={800}
                className="w-full rounded-2xl object-contain"
                style={ehPalavra ? { background: '#ece6d6', maxHeight: 560 } : undefined}
              />
            </figure>
          )}
          {item.videoUrl && (
            <p className="mb-10">
              <a href={item.videoUrl} target="_blank" rel="noreferrer" className="vl6-btn">
                Ver o vídeo desta publicação
              </a>
            </p>
          )}
          <div
            className={
              ehPalavra ? 'vl6-artigo vl6-palavra-texto' : 'vl6-artigo'
            }
            dangerouslySetInnerHTML={{ __html: corpoHtml }}
          />

          {ehPalavra && (assinatura ?? apresentacao?.assinaturaGuardada) && (
            <footer style={{ marginTop: 44 }}>
              <p
                style={{
                  margin: 0,
                  fontFamily: "var(--font-publico-serif), 'Cormorant Garamond', serif",
                  fontSize: 24,
                  fontWeight: 700,
                  color: '#13234f',
                }}
              >
                {(assinatura ?? apresentacao!.assinaturaGuardada)!.veneravelNome}
              </p>
              <p style={{ margin: '2px 0 0', color: '#5d4c22' }}>
                Venerável Mestre
                {(assinatura ?? apresentacao!.assinaturaGuardada)!.gestaoNome
                  ? ` · ${
                      /^gest[aã]o\b/i.test((assinatura ?? apresentacao!.assinaturaGuardada)!.gestaoNome!)
                        ? (assinatura ?? apresentacao!.assinaturaGuardada)!.gestaoNome
                        : `Gestão ${(assinatura ?? apresentacao!.assinaturaGuardada)!.gestaoNome}`
                    }`
                  : ''}
              </p>
            </footer>
          )}

          {!ehPalavra && (
          <div className="mt-14 border-t border-[#e6dfcf] pt-8 text-center">
            <p
              className="text-[22px] font-semibold text-[#13234f]"
              style={{ fontFamily: "var(--font-publico-serif), 'Cormorant Garamond', serif" }}
            >
              Loja Maçônica Verdadeira Luz nº 06
            </p>
            <p className="mt-1 text-sm text-[#6b6656]">
              Gestão 2026/2027 · “{GESTAO_LEMA}”
            </p>
          </div>
          )}

          {!ehPalavra && galeria.length > 1 && (
            <div className="mt-14">
              <p className="vl6-eyebrow">Galeria</p>
              <h2 className="vl6-h2" style={{ fontSize: 32 }}>
                Fotografias desta matéria
              </h2>
              <ul
                className="vl6-c3 mt-8"
                style={{ listStyle: 'none', margin: '32px 0 0', padding: 0 }}
              >
                {galeria.map((src) => (
                  <li key={src}>
                    <img
                      src={src}
                      alt=""
                      loading="lazy"
                      className="aspect-square w-full rounded-[10px] object-cover"
                    />
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div
            className="mt-14 flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-[#e6dfcf] bg-white p-7"
          >
            <p className="vl6-h3">{ehPalavra ? 'Compartilhe esta Palavra com um Irmão.' : 'Gostou? Envie esta matéria para quem estava lá.'}</p>
            <PublicShare path={item.href} titulo={item.titulo} />
          </div>

          <div className="mt-10">
            <Link href={voltarHref} className="vl6-btn vl6-btn-ghost">
              ← {voltarLabel}
            </Link>
          </div>
        </div>
      </section>

      {relacionadas.length > 0 && (
        <section className="vl6-sec" style={{ background: '#ece6d6', paddingTop: 64 }}>
          <div className="vl6-wrap" style={{ maxWidth: 980 }}>
            {ehPalavra ? (
              <PublicPalavraArchive items={relacionadas} veneravelNome={null} titulo="Palavras anteriores" />
            ) : (
              <>
                <p className="vl6-eyebrow">Leia também</p>
                <h2 className="vl6-h2" style={{ marginBottom: 36 }}>
                  Mais notícias
                </h2>
                <ul className="vl6-c3 vl6-rail" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                  {relacionadas.slice(0, 3).map((relacionada) => (
                    <li key={relacionada.slug} className="min-w-0">
                      <PublicNewsCard item={relacionada} />
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </section>
      )}
    </>
  );
}

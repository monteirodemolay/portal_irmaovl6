import Link from '@/components/link';
import { dentroDoPeriodo } from '@vl6/domain';
import { semRodapeDeImportacao } from '@/lib/content/rodape-importacao';
import { GESTAO_LEMA } from '../lib/institutional-content';
import {
  palavraPresentation,
  type PublicEditorialItem,
  type PublicPalavraAutor,
} from '../lib/public-home';
import type { PublicGestao } from '../lib/load-public-home';
import { PublicNewsBrowser, PublicNewsCard } from './public-news-pager';
import { PalavraLeitura } from './palavra-leitura';
import { PublicShare } from './public-share';
import { PublicPalavraArchive, PublicPalavraAutorProfile } from './public-palavra-archive';
import { formatPublicDate, PublicPageHeader } from './public-shell';

function seloData(iso: string | null): { dia: string; mes: string } {
  if (!iso) return { dia: '—', mes: '' };
  const data = new Date(iso);
  return {
    dia: new Intl.DateTimeFormat('pt-BR', { day: '2-digit', timeZone: 'America/Sao_Paulo' }).format(
      data,
    ),
    mes: new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'America/Sao_Paulo' })
      .format(data)
      .replace('.', ''),
  };
}

function tempoLeitura(html: string): number {
  const palavras = html
    .replace(/<[^>]*>/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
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

function autorDaPalavra(
  item: PublicEditorialItem,
  gestoes: PublicGestao[],
): PublicPalavraAutor | null {
  const publicadaEm = item.dataPublicacao ? new Date(item.dataPublicacao).getTime() : null;
  const gestao =
    publicadaEm === null
      ? null
      : (gestoes.find((candidata) => dentroDoPeriodo(candidata, new Date(publicadaEm))) ?? null);
  const resolvida = gestao;
  if (!resolvida?.veneravelNome) return null;
  return {
    nome: resolvida.veneravelNome,
    fotoUrl: resolvida.veneravelFotoUrl,
    gestaoNome: resolvida.nome,
    instagram: resolvida.veneravelInstagram ?? null,
  };
}

function dataLongaPalavra(iso: string | null): string {
  if (!iso) return '';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Sao_Paulo',
  }).format(new Date(iso));
}

/** Palavra do Venerável: memória e fraternidade, aprovada por Luís em 17/12/2026. */
export function PublicPalavraList({
  items,
  veneravelNome,
  gestaoVigente = null,
  gestoes = [],
  brasaoUrl = null,
  legacyUrl,
}: {
  items: PublicEditorialItem[];
  veneravelNome: string | null;
  gestaoVigente?: PublicGestao | null;
  gestoes?: PublicGestao[];
  brasaoUrl?: string | null;
  legacyUrl: string;
}) {
  const [destaque, ...anteriores] = items;
  const autores = Object.fromEntries(
    items.map((item) => [item.slug, autorDaPalavra(item, gestoes)]),
  );
  const autorAtual = destaque ? autores[destaque.slug] : null;
  const fotoVigente = gestaoVigente?.veneravelFotoUrl ?? brasaoUrl;
  const nomeVigente = gestaoVigente?.veneravelNome ?? veneravelNome;
  return (
    <>
      <section className="vl6-palavra-pagina">
        <div className="vl6-wrap vl6-palavra-wrap">
          <p className="vl6-crumb">
            <Link href="/inicio">Início</Link> › Palavra do Venerável
          </p>

          <header className="vl6-palavra-hero">
            {fotoVigente && (
              <div className="vl6-palavra-medalhao">
                <img
                  src={fotoVigente}
                  alt={
                    gestaoVigente?.veneravelFotoUrl && nomeVigente
                      ? `Foto de ${nomeVigente}, Venerável Mestre`
                      : 'Brasão da Verdadeira Luz nº 06'
                  }
                  className={
                    gestaoVigente?.veneravelFotoUrl ? undefined : 'vl6-palavra-medalhao-brasao'
                  }
                />
              </div>
            )}
            <p className="vl6-palavra-kicker">Memória e fraternidade</p>
            <h1>Palavra do Venerável</h1>
            <p className="vl6-palavra-hero-texto">
              Uma palavra para cada semana e um arquivo para guardar o pensamento de quem conduz a
              Verdadeira Luz nº 06.
            </p>
            {nomeVigente && (
              <>
                <p className="vl6-palavra-vigente-nome">{nomeVigente}</p>
                <p className="vl6-palavra-vigente-cargo">
                  Venerável Mestre{gestaoVigente?.nome ? ` · Gestão ${gestaoVigente.nome}` : ''}
                </p>
              </>
            )}
          </header>

          {!destaque ? (
            <p className="vl6-lead" style={{ marginTop: 32 }}>
              Nada para mostrar neste momento. O arquivo continua no{' '}
              <a href={legacyUrl} target="_blank" rel="noreferrer" className="font-bold underline">
                site atual
              </a>
              .
            </p>
          ) : (
            <>
              <article className="vl6-palavra-atual">
                <p className="vl6-palavra-label">
                  Palavra atual · {dataLongaPalavra(destaque.dataPublicacao)}
                </p>
                <h2>{destaque.titulo}</h2>
                {(destaque.subtitulo || destaque.excerpt) && (
                  <p className="vl6-palavra-resumo">{destaque.subtitulo ?? destaque.excerpt}</p>
                )}
                <PublicPalavraAutorProfile autor={autorAtual ?? null} brasaoUrl={brasaoUrl} />
                <div className="vl6-palavra-acoes">
                  <Link href={destaque.href} className="vl6-btn">
                    Ler a Palavra completa
                  </Link>
                  {destaque.videoUrl && (
                    <a
                      href={destaque.videoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="vl6-btn vl6-btn-ghost"
                    >
                      Ver o vídeo
                    </a>
                  )}
                </div>
              </article>

              <PublicPalavraArchive
                items={anteriores}
                veneravelNome={veneravelNome}
                titulo="Semana a semana"
                autores={autores}
                brasaoUrl={brasaoUrl}
                linhaDoTempo
              />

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
  assinatura?: { veneravelNome: string; gestaoNome: string | null; fotoUrl?: string | null } | null;
}) {
  const ehPalavra = item.categoria === 'Palavra do Venerável';
  const apresentacao = ehPalavra ? palavraPresentation(conteudoHtml) : null;
  const corpoHtml = apresentacao?.corpoHtml ?? semRodapeDeImportacao(conteudoHtml);
  const galeria = Array.from(
    new Set(
      Array.from(conteudoHtml.matchAll(/<img\b[^>]*\bsrc=["'](https:\/\/[^"']+)["']/gi)).map(
        (match) => match[1]!,
      ),
    ),
  ).slice(0, 12);
  if (ehPalavra) {
    // Tela única da Palavra (Luís, 19/12/2026): a mesma do pop-up, para
    // todas as Palavras, com a foto e a assinatura do Venerável da época.
    return (
      <>
        <section style={{ paddingBlock: 32 }}>
          <div className="vl6-wrap" style={{ maxWidth: 808 }}>
            <p className="vl6-crumb">
              <Link href="/inicio">Início</Link> › <Link href={voltarHref}>{voltarLabel}</Link>
            </p>
            <article
              style={{
                marginTop: 16,
                overflow: 'hidden',
                borderRadius: 28,
                background: 'linear-gradient(180deg,#fffaf0,#f6efe0)',
                color: '#10233f',
                boxShadow: '0 18px 50px rgba(16,35,63,.14)',
              }}
            >
              <PalavraLeitura
                titulo={item.titulo}
                conteudoHtml={conteudoHtml}
                excerpt={item.excerpt}
                veneravelNome={assinatura?.veneravelNome ?? null}
                gestaoNome={assinatura?.gestaoNome ?? null}
                fotoUrl={assinatura?.fotoUrl ?? item.imagemCapaUrl ?? null}
                dataLabel={formatPublicDate(item.dataPublicacao)}
              >
                <Link href={voltarHref} className="vl6-btn vl6-btn-ghost">
                  Palavras anteriores
                </Link>
                <PublicShare path={item.href} titulo={apresentacao?.tema ?? item.titulo} />
              </PalavraLeitura>
            </article>
          </div>
        </section>
        {relacionadas.length > 0 && (
          <section className="vl6-sec" style={{ background: '#ece6d6', paddingTop: 64 }}>
            <div className="vl6-wrap" style={{ maxWidth: 980 }}>
              <PublicPalavraArchive
                items={relacionadas}
                veneravelNome={null}
                titulo="Palavras anteriores"
              />
            </div>
          </section>
        )}
      </>
    );
  }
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
          {!ehPalavra && (
            <p className="mt-8 text-[15px] text-[#4a4c5c]">
              Por <strong className="text-[#13234f]">Redação</strong>
            </p>
          )}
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
            className={ehPalavra ? 'vl6-artigo vl6-palavra-texto' : 'vl6-artigo'}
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
                      /^gest[aã]o\b/i.test(
                        (assinatura ?? apresentacao!.assinaturaGuardada)!.gestaoNome!,
                      )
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
              <p className="mt-1 text-sm text-[#6b6656]">Gestão 2026/2027 · “{GESTAO_LEMA}”</p>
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

          <PublicShare path={item.href} titulo={item.titulo} />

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
              <PublicPalavraArchive
                items={relacionadas}
                veneravelNome={null}
                titulo="Palavras anteriores"
              />
            ) : (
              <>
                <p className="vl6-eyebrow">Leia também</p>
                <h2 className="vl6-h2" style={{ marginBottom: 36 }}>
                  Mais notícias
                </h2>
                <ul
                  className="vl6-c3 vl6-rail"
                  style={{ listStyle: 'none', margin: 0, padding: 0 }}
                >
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

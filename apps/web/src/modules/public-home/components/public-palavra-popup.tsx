'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { palavraPresentation } from '../lib/public-home';
import { PublicShare } from './public-share';

/**
 * Palavra da semana na página inicial: abre em janela por cima do site
 * (central no computador, tela cheia suave no celular), fecha no X, no
 * Esc ou tocando fora. Foto e dizeres vêm da Gestão vigente, então o
 * padrão permanece quando o Venerável mudar. A foto preenche a largura
 * do cartão, com enquadramento superior para não cortar a cabeça e
 * esmaecimento nas laterais e embaixo para disfarçar o fim dos ombros.
 */
export function PublicPalavraPopup({
  titulo,
  conteudoHtml,
  excerpt,
  href,
  veneravelNome,
  gestaoNome,
  fotoUrl,
  dataLabel,
  variante = 'site',
  anterioresHref = '/inicio/palavra-do-veneravel',
}: {
  titulo: string;
  conteudoHtml: string | null;
  excerpt: string;
  href: string;
  veneravelNome: string;
  gestaoNome: string | null;
  fotoUrl: string | null;
  dataLabel: string;
  /** `portal`: botões e textos no estilo do Portal do Irmão, sem compartilhar. */
  variante?: 'site' | 'portal';
  anterioresHref?: string;
}) {
  const portal = variante === 'portal';
  const [aberto, setAberto] = useState(false);
  // Mesma apresentação única da página: tema e subtítulo no cabeçalho,
  // corpo a partir da saudação, autor uma vez e assinatura ao final.
  const apresentacao = conteudoHtml ? palavraPresentation(conteudoHtml) : null;
  useEffect(() => {
    if (!aberto) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAberto(false);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [aberto]);
  return (
    <>
      <button
        type="button"
        className={
          portal
            ? 'inline-flex min-h-10 items-center rounded-xl bg-[#0b1f3a] px-4 text-sm font-extrabold text-white'
            : 'vl6-btn vl6-btn-gold'
        }
        onClick={() => setAberto(true)}
      >
        Abrir a Palavra
      </button>
      {aberto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Palavra do Venerável"
          onClick={() => setAberto(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 80,
            background: 'rgba(8,20,40,.72)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <article
            onClick={(event) => event.stopPropagation()}
            style={{
              position: 'relative',
              width: 'min(760px,100%)',
              maxHeight: '92dvh',
              overflowY: 'auto',
              overscrollBehavior: 'contain',
              WebkitOverflowScrolling: 'touch',
              borderRadius: 28,
              background: 'linear-gradient(180deg,#fffaf0,#f6efe0)',
              color: '#10233f',
              boxShadow: '0 30px 90px rgba(0,0,0,.45)',
            }}
          >
            <button
              type="button"
              aria-label="Fechar"
              onClick={() => setAberto(false)}
              style={{
                position: 'absolute',
                top: 14,
                right: 14,
                zIndex: 2,
                width: 42,
                height: 42,
                borderRadius: 999,
                border: '1px solid #d8bd7a',
                background: '#0b1d36',
                color: '#f3d98b',
                fontSize: 22,
                cursor: 'pointer',
              }}
            >
              ×
            </button>
            {fotoUrl && (
              <div
                style={{
                  position: 'relative',
                  overflow: 'hidden',
                  isolation: 'isolate',
                  background: 'linear-gradient(180deg,#f3ead7 0%,#ece6d6 58%,#fffaf0 100%)',
                }}
              >
                <img
                  src={fotoUrl}
                  alt=""
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    objectPosition: '50% 8%',
                    transform: 'scale(1.16)',
                    filter: 'blur(18px) saturate(.82)',
                    opacity: 0.52,
                    display: 'block',
                  }}
                />
                <img
                  src={fotoUrl}
                  alt={`Foto oficial de ${veneravelNome}`}
                  width={1000}
                  height={1250}
                  style={{
                    position: 'relative',
                    zIndex: 1,
                    width: '100%',
                    height: 'clamp(340px, 48dvh, 480px)',
                    objectFit: 'cover',
                    objectPosition: '50% 8%',
                    transform: 'scale(1.03)',
                    display: 'block',
                  }}
                />
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    zIndex: 2,
                    pointerEvents: 'none',
                    background:
                      'linear-gradient(90deg,rgba(255,250,240,.72) 0%,rgba(255,250,240,.22) 9%,transparent 22%,transparent 78%,rgba(255,250,240,.22) 91%,rgba(255,250,240,.72) 100%),linear-gradient(0deg,#fffaf0 0%,rgba(255,250,240,.82) 16%,rgba(255,250,240,.28) 34%,transparent 56%),radial-gradient(ellipse at 8% 100%,rgba(255,250,240,.96),transparent 58%),radial-gradient(ellipse at 92% 100%,rgba(255,250,240,.96),transparent 58%)',
                  }}
                />
              </div>
            )}
            <div style={{ padding: '28px clamp(22px,5vw,48px) 40px' }}>
              <p className="vl6-eyebrow">Palavra do Venerável · {dataLabel}</p>
              <h2
                className={portal ? 'font-display text-3xl font-semibold leading-tight' : 'vl6-h2'}
                style={{ marginTop: 12, color: '#13234f' }}
              >
                {apresentacao?.tema ?? titulo}
              </h2>
              {apresentacao?.subtitulo && (
                <p
                  style={{
                    marginTop: 10,
                    fontFamily: "var(--font-publico-serif), 'Cormorant Garamond', serif",
                    fontStyle: 'italic',
                    fontSize: 21,
                    lineHeight: 1.45,
                    color: '#5d4c22',
                  }}
                >
                  {apresentacao.subtitulo}
                </p>
              )}
              {apresentacao ? (
                <div
                  className={
                    portal
                      ? 'prose prose-slate max-w-none text-[17px] leading-relaxed'
                      : 'vl6-artigo vl6-palavra-texto'
                  }
                  style={{ marginTop: 24 }}
                  dangerouslySetInnerHTML={{ __html: apresentacao.corpoHtml }}
                />
              ) : (
                excerpt && <p style={{ marginTop: 20, fontSize: 18, lineHeight: 1.7 }}>{excerpt}</p>
              )}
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
                  {veneravelNome}
                </p>
                <p style={{ margin: '2px 0 0', color: '#5d4c22' }}>
                  Venerável Mestre
                  {gestaoNome
                    ? ` · ${/^gest[aã]o\b/i.test(gestaoNome) ? gestaoNome : `Gestão ${gestaoNome}`}`
                    : ''}
                </p>
              </footer>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href={href}
                  className={
                    portal
                      ? 'inline-flex min-h-11 items-center rounded-xl bg-[#0b1f3a] px-4 text-sm font-extrabold text-white'
                      : 'vl6-btn'
                  }
                >
                  Ver na página da Palavra
                </Link>
                <Link
                  href={anterioresHref}
                  className={
                    portal
                      ? 'inline-flex min-h-11 items-center rounded-xl border border-[#d6ccb4] px-4 text-sm font-bold text-[#13234f]'
                      : 'vl6-btn vl6-btn-ghost'
                  }
                >
                  Palavras anteriores
                </Link>
              </div>
              {!portal && <PublicShare path={href} titulo={apresentacao?.tema ?? titulo} />}
            </div>
          </article>
        </div>
      )}
    </>
  );
}

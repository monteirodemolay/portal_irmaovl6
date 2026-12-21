'use client';

import Link from '@/components/link';
import { useEffect, useState } from 'react';
import { palavraPresentation } from '../lib/public-home';
import { PalavraLeitura } from './palavra-leitura';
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
  // Só o tema, para o título do compartilhamento; a leitura fica na
  // PalavraLeitura, a mesma tela da página de cada Palavra.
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
            <PalavraLeitura
              titulo={titulo}
              conteudoHtml={conteudoHtml}
              excerpt={excerpt}
              veneravelNome={veneravelNome}
              gestaoNome={gestaoNome}
              fotoUrl={fotoUrl}
              dataLabel={dataLabel}
              variante={variante}
            >
              <div className="flex flex-wrap gap-3">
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
            </PalavraLeitura>
          </article>
        </div>
      )}
    </>
  );
}

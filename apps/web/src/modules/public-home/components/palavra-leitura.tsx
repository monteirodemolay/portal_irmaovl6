import type { ReactNode } from 'react';
import { palavraPresentation, palavraTituloPadrao } from '../lib/public-home';

/**
 * Tela única de leitura da Palavra do Venerável (Luís, 19/12/2026): a
 * mesma do pop-up, repetida na página de cada Palavra, no Site e no
 * Portal, para todas as Palavras, novas e importadas. Foto oficial do
 * Venerável no topo, data, tema e subtítulo uma vez, o texto, a
 * assinatura uma vez ao final e os botões. Imagens do texto iguais à
 * foto do topo saem, para não repetir.
 */
export function PalavraLeitura({
  titulo,
  conteudoHtml,
  excerpt = '',
  veneravelNome,
  gestaoNome,
  fotoUrl,
  dataLabel,
  variante = 'site',
  children,
}: {
  titulo: string;
  conteudoHtml: string | null;
  excerpt?: string;
  /** Quem assina; sem ele vale a assinatura guardada no texto. */
  veneravelNome: string | null;
  gestaoNome: string | null;
  fotoUrl: string | null;
  dataLabel: string;
  variante?: 'site' | 'portal';
  /** Botões ao final (página, anteriores, compartilhar). */
  children?: ReactNode;
}) {
  const portal = variante === 'portal';
  const apresentacao = conteudoHtml ? palavraPresentation(conteudoHtml) : null;
  const guardada = apresentacao?.assinaturaGuardada ?? null;
  const nome = veneravelNome ?? guardada?.veneravelNome ?? 'Venerável Mestre';
  const gestao = veneravelNome ? gestaoNome : (guardada?.gestaoNome ?? gestaoNome);
  const corpoHtml =
    apresentacao && fotoUrl
      ? apresentacao.corpoHtml.replace(/<img\b[^>]*>/gi, (tag) =>
          tag.includes(fotoUrl) ? '' : tag,
        )
      : (apresentacao?.corpoHtml ?? '');
  return (
    <>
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
            alt={`Foto oficial de ${nome}`}
            width={1000}
            height={1250}
            // No celular a foto preenche a largura do cartão; no computador
            // aparece inteira (Luís, 21/12/2026: cortava o rosto), com o
            // fundo esfumaçado da própria foto nas laterais.
            className="object-cover sm:object-contain"
            style={{
              position: 'relative',
              zIndex: 1,
              width: '100%',
              height: 'clamp(340px, 48dvh, 480px)',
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
          {apresentacao?.tema ?? palavraTituloPadrao(titulo)}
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
            dangerouslySetInnerHTML={{ __html: corpoHtml }}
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
            {nome}
          </p>
          <p style={{ margin: '2px 0 0', color: '#5d4c22' }}>
            Venerável Mestre
            {gestao ? ` · ${/^gest[aã]o\b/i.test(gestao) ? gestao : `Gestão ${gestao}`}` : ''}
          </p>
        </footer>
        {children && <div className="mt-8">{children}</div>}
      </div>
    </>
  );
}

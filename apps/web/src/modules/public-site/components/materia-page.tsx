import Link from 'next/link';
import { sanitizePublicHtml } from '@/modules/public-home/lib/public-home';
import type { SiteConteudo } from '../lib/site-content';
import type { EditoriaPublica, Materia, MateriaResumo } from '../lib/wix-site-api';
import { dataCurta, Eyebrow, H2, hrefMateria, NewsCard } from './parts';
import { ShareButtons } from './share-buttons';
import { SiteShell } from './site-shell';

const BASE: Record<EditoriaPublica, string> = {
  Notícias: '/inicio/noticias',
  'Palavra do Venerável': '/inicio/palavra-do-veneravel',
};

/** Leitura de uma matéria (Notícia ou Palavra) no padrão do site. */
export function MateriaPage({
  conteudo,
  materia,
  relacionadas,
}: {
  conteudo: SiteConteudo;
  materia: Materia;
  relacionadas: MateriaResumo[];
}) {
  const path = hrefMateria(materia);
  const outras = relacionadas.filter((m) => m.id !== materia.id).slice(0, 3);
  return (
    <SiteShell conteudo={conteudo}>
      <article className="narrow article-h">
        <div className="crumb">
          <Link href="/inicio">Início</Link> ›{' '}
          <Link href={BASE[materia.editoria]}>{materia.editoria}</Link>
        </div>
        <Eyebrow>
          {materia.editoria} · {dataCurta(materia.dataPublicacao)} · {materia.minutosLeitura} min de
          leitura
        </Eyebrow>
        <h1 className="h1 rise">{materia.titulo}</h1>
        {materia.resumo && materia.editoria === 'Notícias' ? (
          <p className="article-lead">{materia.resumo}</p>
        ) : null}
        <div className="byline">
          <span>
            Por{' '}
            <strong>
              {materia.editoria === 'Palavra do Venerável' ? 'Venerável Mestre' : 'Redação'}
            </strong>
          </span>
          <ShareButtons titulo={materia.titulo} path={path} />
        </div>
        {materia.capaUrl ? (
          <img
            src={materia.capaUrl}
            alt={materia.capaAlt}
            style={{ width: '100%', height: 'auto', borderRadius: 14, display: 'block' }}
          />
        ) : null}
        {materia.instagramEmbed ? (
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <iframe
              title="Vídeo no Instagram"
              src={materia.instagramEmbed}
              loading="lazy"
              allow="encrypted-media; picture-in-picture"
              style={{
                width: '100%',
                maxWidth: 400,
                aspectRatio: '9 / 16',
                border: 0,
                borderRadius: 14,
                background: '#fff',
              }}
            />
          </div>
        ) : null}
        <div
          className="prose"
          dangerouslySetInnerHTML={{ __html: sanitizePublicHtml(materia.html) }}
        />
        <div
          style={{
            padding: 20,
            background: '#fff',
            borderRadius: 14,
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 14,
            margin: '20px 0 0',
          }}
        >
          <span style={{ fontWeight: 700 }}>Gostou? Envie para quem vai gostar de ler.</span>
          <ShareButtons titulo={materia.titulo} path={path} />
        </div>
      </article>
      {outras.length ? (
        <section className="wrap sec">
          <div style={{ marginBottom: 24 }}>
            <Eyebrow>Leia também</Eyebrow>
            <H2>{materia.editoria === 'Notícias' ? 'Mais notícias' : 'Outras mensagens'}</H2>
          </div>
          <div className="rail">
            {outras.map((m) => (
              <NewsCard key={m.id} item={m} />
            ))}
          </div>
        </section>
      ) : null}
    </SiteShell>
  );
}

const POR_PAGINA = 12;

export function paginaDe(raw: string | string[] | undefined): number {
  const n = Number(Array.isArray(raw) ? raw[0] : raw);
  return Number.isInteger(n) && n > 1 ? Math.min(n, 100) : 1;
}

export { POR_PAGINA };

export function Paginacao({
  base,
  pagina,
  total,
}: {
  base: string;
  pagina: number;
  total: number;
}) {
  const ultima = Math.max(1, Math.ceil(total / POR_PAGINA));
  if (ultima <= 1) return null;
  return (
    <nav className="pager" aria-label="Páginas">
      {pagina > 1 ? (
        <Link className="btn" href={pagina === 2 ? base : `${base}?pagina=${pagina - 1}`}>
          ← Mais recentes
        </Link>
      ) : null}
      <span style={{ alignSelf: 'center', color: 'var(--soft)', fontSize: 14 }}>
        Página {pagina} de {ultima}
      </span>
      {pagina < ultima ? (
        <Link className="btn solid" href={`${base}?pagina=${pagina + 1}`}>
          Mais antigas →
        </Link>
      ) : null}
    </nav>
  );
}

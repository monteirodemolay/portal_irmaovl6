'use client';

import Link from '@/components/link';
import { useMemo, useState } from 'react';
import type { PublicAssunto, PublicEditorialItem } from '../lib/public-home';
import { formatPublicDate } from '../lib/public-date';

const ASSUNTOS: ('Todas' | PublicAssunto)[] = [
  'Todas',
  'Sessões',
  'Eventos',
  'Ação social',
  'Juventude',
  'Estudos',
  'Patrimônio',
];

/** Card de notícia do modelo, usado na home, na lista e no leia também. */
export function PublicNewsCard({ item }: { item: PublicEditorialItem }) {
  return (
    <Link href={item.href} className="vl6-card vl6-lift vl6-zoom block h-full">
      <span className="vl6-news-img">
        {item.imagemCapaUrl ? (
          <img src={item.imagemCapaUrl} alt="" loading="lazy" />
        ) : (
          <span className="flex h-full items-center justify-center bg-[#13234f] p-8">
            <img
              src="https://static.wixstatic.com/media/fda302_08d44230f87140dc8b23357c83be47aa~mv2.png/v1/crop/x_329,y_143,w_1338,h_1342/fill/w_480,h_481,al_c,q_90,enc_avif,quality_auto/fda302_08d44230f87140dc8b23357c83be47aa~mv2.png"
              alt=""
              width={90}
              height={90}
              style={{ width: 90, height: 'auto' }}
            />
          </span>
        )}
      </span>
      <span className="block p-6">
        <span className="vl6-meta block">
          {item.assunto} · {formatPublicDate(item.dataPublicacao)}
        </span>
        <span className="vl6-h3 mt-2.5 block">{item.titulo}</span>
        {item.excerpt && (
          <span className="mt-2.5 line-clamp-3 block text-[15px] leading-relaxed text-[#4a4c5c]">
            {item.excerpt}
          </span>
        )}
      </span>
    </Link>
  );
}

/**
 * Notícias com filtros por assunto e carregar mais, no modelo.
 * O destaque é a matéria mais recente; os filtros só reordenam o que já
 * veio publicado, sem nova leitura do banco.
 */
export function PublicNewsBrowser({ items }: { items: PublicEditorialItem[] }) {
  const [assunto, setAssunto] = useState<(typeof ASSUNTOS)[number]>('Todas');
  const [visiveis, setVisiveis] = useState(9);
  const filtradas = useMemo(
    () => (assunto === 'Todas' ? items : items.filter((item) => item.assunto === assunto)),
    [items, assunto],
  );
  const destaque = assunto === 'Todas' ? filtradas[0] : undefined;
  const grade = (destaque ? filtradas.slice(1) : filtradas).slice(0, visiveis);

  return (
    <div>
      <div className="mb-10 flex flex-wrap gap-2.5" role="group" aria-label="Filtrar por assunto">
        {ASSUNTOS.map((opcao) => (
          <button
            key={opcao}
            type="button"
            className="vl6-chip"
            aria-pressed={assunto === opcao}
            onClick={() => {
              setAssunto(opcao);
              setVisiveis(9);
            }}
          >
            {opcao}
          </button>
        ))}
      </div>

      {filtradas.length === 0 ? (
        <p className="vl6-lead">Nenhuma matéria neste assunto por enquanto.</p>
      ) : (
        <>
          {destaque && (
            <Link
              href={destaque.href}
              className="vl6-card vl6-lift vl6-zoom vl6-c2 mb-10"
              style={{ gap: 0 }}
            >
              <span className="vl6-news-img" style={{ height: '100%', minHeight: 320 }}>
                {destaque.imagemCapaUrl ? (
                  <img src={destaque.imagemCapaUrl} alt="" loading="lazy" />
                ) : (
                  <span className="flex h-full items-center justify-center bg-[#13234f] p-10">
                    <img
                      src="https://static.wixstatic.com/media/fda302_08d44230f87140dc8b23357c83be47aa~mv2.png/v1/crop/x_329,y_143,w_1338,h_1342/fill/w_480,h_481,al_c,q_90,enc_avif,quality_auto/fda302_08d44230f87140dc8b23357c83be47aa~mv2.png"
                      alt=""
                      width={110}
                      height={110}
                      style={{ width: 110, height: 'auto' }}
                    />
                  </span>
                )}
              </span>
              <span className="block p-8 sm:p-10">
                <span className="vl6-meta block">
                  Destaque · {formatPublicDate(destaque.dataPublicacao)}
                </span>
                <span className="vl6-h2 block" style={{ fontSize: 36 }}>
                  {destaque.titulo}
                </span>
                {destaque.excerpt && (
                  <span className="vl6-lead mt-4 line-clamp-4 block">{destaque.excerpt}</span>
                )}
                <span className="mt-6 block font-bold text-[#9a7424]">Ler matéria →</span>
              </span>
            </Link>
          )}
          <ul className="vl6-c3" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {grade.map((item) => (
              <li key={item.slug} className="min-w-0">
                <PublicNewsCard item={item} />
              </li>
            ))}
          </ul>
          {filtradas.length - (destaque ? 1 : 0) > visiveis && (
            <div className="mt-12 text-center">
              <button
                type="button"
                className="vl6-btn vl6-btn-ghost"
                onClick={() => setVisiveis((value) => value + 9)}
              >
                Carregar mais notícias
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export interface PublicNewsPagerItem {
  slug: string;
  href: string;
  titulo: string;
  imagemCapaUrl: string | null;
  quando: string;
}

/** Compatibilidade: trilho simples de notícias, sem paginação nova. */
export function PublicNewsPager({ items }: { items: PublicNewsPagerItem[] }) {
  return (
    <ul className="vl6-c3 vl6-rail" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
      {items.slice(0, 3).map((item) => (
        <li key={item.slug} className="min-w-0">
          <Link href={item.href} className="vl6-card vl6-lift vl6-zoom block h-full">
            <span className="vl6-news-img">
              {item.imagemCapaUrl && <img src={item.imagemCapaUrl} alt="" loading="lazy" />}
            </span>
            <span className="block p-6">
              <span className="vl6-meta block">{item.quando}</span>
              <span className="vl6-h3 mt-2.5 block">{item.titulo}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

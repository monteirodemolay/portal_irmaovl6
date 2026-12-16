'use client';

import Link from 'next/link';
import { useState } from 'react';

export interface PublicNewsPagerItem {
  slug: string;
  href: string;
  titulo: string;
  imagemCapaUrl: string | null;
  quando: string;
}

const POR_PAGINA = 2;

/**
 * "Acontece na Verdadeira Luz": duas notícias por vez, miniatura à
 * esquerda, título truncado e tempo relativo, com a paginação
 * « ‹ 1/13 › » do blog do vl6.com.br.
 */
export function PublicNewsPager({ items }: { items: PublicNewsPagerItem[] }) {
  const [pagina, setPagina] = useState(0);
  const total = Math.max(1, Math.ceil(items.length / POR_PAGINA));
  const atual = items.slice(pagina * POR_PAGINA, pagina * POR_PAGINA + POR_PAGINA);

  const botao =
    'flex h-11 w-11 items-center justify-center text-2xl text-[#303132] disabled:text-[#b9b4ab]';

  return (
    <div>
      <ul className="mt-8 flex flex-col gap-8">
        {atual.map((item) => (
          <li key={item.slug}>
            <Link href={item.href} className="group grid grid-cols-[minmax(0,44%)_1fr] gap-4">
              <span className="block aspect-[4/3] overflow-hidden bg-[#0b1f4d]">
                {item.imagemCapaUrl && (
                  <img
                    src={item.imagemCapaUrl}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover transition group-hover:scale-[1.02]"
                  />
                )}
              </span>
              <span className="flex min-w-0 flex-col justify-between py-0.5">
                <span className="line-clamp-3 text-lg font-semibold leading-snug text-[#303132] group-hover:underline sm:text-xl">
                  {item.titulo}
                </span>
                <span className="mt-3 text-base text-[#5d5d61]">{item.quando}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {total > 1 && (
        <nav
          aria-label="Páginas de notícias"
          className="mt-8 flex items-center justify-center gap-4 sm:gap-8"
        >
          <button
            type="button"
            className={botao}
            aria-label="Primeira página"
            disabled={pagina === 0}
            onClick={() => setPagina(0)}
          >
            «
          </button>
          <button
            type="button"
            className={botao}
            aria-label="Página anterior"
            disabled={pagina === 0}
            onClick={() => setPagina(pagina - 1)}
          >
            ‹
          </button>
          <span className="min-w-[3.5rem] text-center text-lg">
            {pagina + 1}/{total}
          </span>
          <button
            type="button"
            className={botao}
            aria-label="Próxima página"
            disabled={pagina >= total - 1}
            onClick={() => setPagina(pagina + 1)}
          >
            ›
          </button>
          <button
            type="button"
            className={botao}
            aria-label="Última página"
            disabled={pagina >= total - 1}
            onClick={() => setPagina(total - 1)}
          >
            »
          </button>
        </nav>
      )}
    </div>
  );
}

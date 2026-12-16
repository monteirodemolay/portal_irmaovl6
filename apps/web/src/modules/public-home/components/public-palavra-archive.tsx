'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { PublicEditorialItem } from '../lib/public-home';

/** Arquivo natural das Palavras anteriores: lista por data, busca discreta. */
export function PublicPalavraArchive({
  items,
  veneravelNome,
  titulo = 'Anteriores',
}: {
  items: PublicEditorialItem[];
  veneravelNome: string | null;
  titulo?: string;
}) {
  const [busca, setBusca] = useState('');
  const filtrados = useMemo(() => {
    const termo = busca
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .trim();
    if (!termo) return items;
    return items.filter((item) =>
      `${item.titulo} ${item.excerpt} ${item.dataPublicacao ?? ''} ${veneravelNome ?? ''}`
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .includes(termo),
    );
  }, [busca, items, veneravelNome]);
  if (items.length === 0) return null;
  return (
    <>
      <div
        className="flex flex-wrap items-end justify-between gap-4"
        style={{ marginTop: 64, marginBottom: 12 }}
      >
        <h2 className="vl6-h2">{titulo}</h2>
        <input
          type="search"
          value={busca}
          onChange={(event) => setBusca(event.target.value)}
          placeholder="Buscar por tema, ano ou Gestão"
          aria-label="Buscar nas Palavras anteriores"
          className="vl6-input"
          style={{ width: 'min(320px,100%)', borderRadius: 999 }}
        />
      </div>
      {filtrados.length === 0 ? (
        <p className="vl6-lead">Nenhuma palavra encontrada para essa busca.</p>
      ) : (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {filtrados.map((item) => (
            <li key={item.slug} style={{ borderBottom: '1px solid #e6dfcf' }}>
              <Link href={item.href} className="flex items-center gap-5 py-5">
                <span className="min-w-0">
                  <span className="vl6-h3 block">{item.titulo}</span>
                  {item.subtitulo && item.subtitulo.length <= 200 && (
                    <span className="mt-1 block text-[15px] italic text-[#5d4c22]">{item.subtitulo}</span>
                  )}
                  <span className="mt-1 block text-sm text-[#6b6656]">
                    {item.dataPublicacao
                      ? new Intl.DateTimeFormat('pt-BR', {
                          day: '2-digit',
                          month: 'long',
                          year: 'numeric',
                          timeZone: 'America/Sao_Paulo',
                        }).format(new Date(item.dataPublicacao))
                      : ''}
                    {item.videoUrl ? ' · com vídeo' : ''}
                  </span>
                </span>
                <span aria-hidden="true" className="ml-auto font-bold text-[#9a7424]">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

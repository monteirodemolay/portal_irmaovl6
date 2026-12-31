'use client';

import Link from '@/components/link';
import { useMemo, useState } from 'react';
import type { PublicEditorialItem, PublicPalavraAutor } from '../lib/public-home';

export function PublicPalavraAutorProfile({
  autor,
  brasaoUrl,
}: {
  autor: PublicPalavraAutor | null;
  brasaoUrl: string | null;
}) {
  const fotoUrl = autor?.fotoUrl ?? brasaoUrl;
  const nome = autor?.nome ?? 'Venerável Mestre';
  const detalhes = [
    autor?.nome ? 'Venerável Mestre' : null,
    autor?.gestaoNome ? `Gestão ${autor.gestaoNome}` : null,
  ].filter(Boolean);

  return (
    <div className="vl6-palavra-autor">
      {fotoUrl ? (
        <img
          src={fotoUrl}
          alt={autor?.nome ? `Foto de ${autor.nome}` : 'Brasão da Verdadeira Luz nº 06'}
          className={autor?.fotoUrl ? undefined : 'vl6-palavra-autor-brasao'}
          loading="lazy"
        />
      ) : (
        <span className="vl6-palavra-autor-sem-foto" aria-hidden="true">
          VL6
        </span>
      )}
      <div className="min-w-0">
        <small>Autor da Palavra</small>
        <strong>{nome}</strong>
        {(detalhes.length > 0 || autor?.instagram) && (
          <span>
            {detalhes.join(' · ')}
            {autor?.instagram && (
              <>
                {detalhes.length > 0 ? ' · ' : ''}
                <a
                  href={`https://www.instagram.com/${autor.instagram}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  @{autor.instagram}
                </a>
              </>
            )}
          </span>
        )}
      </div>
    </div>
  );
}

function dataLonga(iso: string | null): string {
  if (!iso) return '';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Sao_Paulo',
  }).format(new Date(iso));
}

/** Arquivo natural das Palavras anteriores: lista por data, busca discreta. */
export function PublicPalavraArchive({
  items,
  veneravelNome,
  titulo = 'Anteriores',
  autores,
  brasaoUrl = null,
  linhaDoTempo = false,
}: {
  items: PublicEditorialItem[];
  veneravelNome: string | null;
  titulo?: string;
  autores?: Record<string, PublicPalavraAutor | null>;
  brasaoUrl?: string | null;
  linhaDoTempo?: boolean;
}) {
  const [busca, setBusca] = useState('');
  const filtrados = useMemo(() => {
    const termo = busca
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
    if (!termo) return items;
    return items.filter((item) => {
      const autor = autores?.[item.slug];
      return `${item.titulo} ${item.excerpt} ${item.dataPublicacao ?? ''} ${veneravelNome ?? ''} ${autor?.nome ?? ''} ${autor?.gestaoNome ?? ''} ${autor?.instagram ?? ''}`
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .includes(termo);
    });
  }, [autores, busca, items, veneravelNome]);
  if (items.length === 0) return null;
  return (
    <>
      <div
        className="flex flex-wrap items-end justify-between gap-4"
        style={{ marginTop: linhaDoTempo ? 56 : 64, marginBottom: 12 }}
      >
        <div>
          <h2 className="vl6-h2">{titulo}</h2>
          {linhaDoTempo && (
            <p className="vl6-palavra-anteriores-texto">
              As Palavras anteriores ficam em ordem de data, sempre com foto, nome e Gestão de quem
              as assinou.
            </p>
          )}
        </div>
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
      ) : linhaDoTempo ? (
        <div className="vl6-palavra-linha-tempo">
          {filtrados.map((item) => (
            <article key={item.slug} className="vl6-palavra-card">
              <time dateTime={item.dataPublicacao ?? undefined}>
                {dataLonga(item.dataPublicacao)}
              </time>
              <h3>{item.titulo}</h3>
              {(item.subtitulo || item.excerpt) && <p>{item.subtitulo ?? item.excerpt}</p>}
              <PublicPalavraAutorProfile
                autor={autores?.[item.slug] ?? null}
                brasaoUrl={brasaoUrl}
              />
              <div className="vl6-palavra-card-acoes">
                <Link href={item.href}>Ler a Palavra</Link>
                {item.videoUrl && (
                  <a href={item.videoUrl} target="_blank" rel="noreferrer">
                    Ver o vídeo
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {filtrados.map((item) => (
            <li key={item.slug} style={{ borderBottom: '1px solid #e6dfcf' }}>
              <Link href={item.href} className="flex items-center gap-5 py-5">
                <span className="min-w-0">
                  <span className="vl6-h3 block">{item.titulo}</span>
                  {item.subtitulo && item.subtitulo.length <= 200 && (
                    <span className="mt-1 block text-[15px] italic text-[#5d4c22]">
                      {item.subtitulo}
                    </span>
                  )}
                  <span className="mt-1 block text-sm text-[#6b6656]">
                    {dataLonga(item.dataPublicacao)}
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

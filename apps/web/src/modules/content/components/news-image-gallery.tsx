'use client';

import * as React from 'react';
import { PhotoGallery, type MediaViewerItem } from '@vl6/ui';

export interface NewsImageGalleryProps {
  images: string[];
  title: string;
}

/** Carrega a foto no navegador e diz se ela abriu de verdade (não vazia). */
function loadsAsPhoto(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image.naturalWidth > 2 && image.naturalHeight > 2);
    image.onerror = () => resolve(false);
    image.src = url;
  });
}

/**
 * Fotos de uma notícia (`/noticias/[slug]`) — mesma galeria do Acervo VL6
 * (`PhotoGallery`: foto grande, miniaturas, troca automática, tela cheia).
 * Antes de exibir, confere cada foto no navegador e esconde as que não
 * abrem, para nunca mostrar quadro em branco ou foto quebrada.
 */
export function NewsImageGallery({ images: sourceImages, title }: NewsImageGalleryProps) {
  const [images, setImages] = React.useState<string[]>([]);

  React.useEffect(() => {
    let cancelled = false;
    void Promise.all(sourceImages.map(loadsAsPhoto)).then((results) => {
      if (!cancelled) setImages(sourceImages.filter((_, index) => results[index]));
    });
    return () => {
      cancelled = true;
    };
  }, [sourceImages]);

  const photos = React.useMemo<MediaViewerItem[]>(
    () =>
      images.map((url, index) => ({
        kind: 'imagem',
        src: url,
        title: `Foto ${index + 1} de ${title}`,
      })),
    [images, title],
  );

  if (images.length === 0) return null;

  return (
    <section className="mx-auto mt-10 max-w-5xl">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <p className="text-accent text-xs font-semibold uppercase tracking-[0.18em]">Galeria</p>
          <h2 className="font-display mt-1 text-2xl font-semibold">Fotos da notícia</h2>
        </div>
        <span className="text-muted text-xs">
          {images.length} {images.length === 1 ? 'imagem' : 'imagens'}
        </span>
      </div>

      <PhotoGallery photos={photos} />
    </section>
  );
}

'use client';

import { useState, useTransition } from 'react';
import { Button } from '@vl6/ui';
import { setParamasonicEntityPhotoStateAction } from '../actions/paramasonic-entity-photo-actions';

/** Publicar, voltar a rascunho ou encerrar uma foto da entidade. */
export function EntityPhotoStateButtons({
  entityId,
  mediaId,
  state,
  publicarNoSite,
}: {
  entityId: string;
  mediaId: string;
  state: 'rascunho' | 'publicado' | 'encerrado';
  publicarNoSite: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function change(next: 'rascunho' | 'publicado' | 'encerrado') {
    startTransition(async () => {
      const result = await setParamasonicEntityPhotoStateAction(
        entityId,
        mediaId,
        next,
        publicarNoSite,
      );
      setError(result.error);
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-1">
      {state !== 'publicado' && (
        <Button type="button" size="sm" disabled={pending} onClick={() => change('publicado')}>
          Publicar
        </Button>
      )}
      {state === 'publicado' && (
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={() => change('encerrado')}
        >
          Encerrar
        </Button>
      )}
      {state !== 'rascunho' && (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={pending}
          onClick={() => change('rascunho')}
        >
          Voltar a rascunho
        </Button>
      )}
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}

'use client';

import { useState, useTransition } from 'react';
import { Button } from '@vl6/ui';
import { linkAvailableAffiliationsAction } from '../actions/paramasonic-entity-actions';

/** Liga de uma vez as afiliações paramaçônicas já cadastradas dos Irmãos às entidades. */
export function LinkAvailableAffiliationsRunner({ entityId }: { entityId: string }) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-start gap-2">
      <Button
        type="button"
        variant="outline"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            setMessage(null);
            const state = await linkAvailableAffiliationsAction(entityId);
            if (state.error || !state.result) {
              setError(state.error ?? 'Não foi possível vincular.');
              return;
            }
            const { vinculadas, jaVinculadas, semEntidade } = state.result;
            setMessage(
              `${vinculadas} afiliação(ões) vinculada(s), ${jaVinculadas} já estavam vinculadas e ${semEntidade} sem entidade cadastrada correspondente.`,
            );
          })
        }
      >
        {pending ? 'Vinculando...' : 'Vincular afiliações dos Irmãos'}
      </Button>
      {message && <p className="text-muted text-xs">{message}</p>}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

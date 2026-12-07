'use client';

import { useState, useTransition } from 'react';
import { Button } from '@vl6/ui';
import { linkMemberAffiliationToEntityAction } from '../actions/paramasonic-entity-actions';

/** Liga a afiliação do Irmão ao cadastro dele na entidade (aparece nos dois lugares). */
export function LinkAffiliationButton({
  memberId,
  recordId,
  entityId,
}: {
  memberId: string;
  recordId: string;
  entityId: string;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await linkMemberAffiliationToEntityAction(memberId, recordId, entityId);
            setError(result.error);
          })
        }
      >
        {pending ? 'Vinculando...' : 'Vincular ao cadastro da entidade'}
      </Button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </span>
  );
}

'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button } from '@vl6/ui';
import type { BulkPublishState } from '@/modules/content/lib/bulk-publish';

/**
 * Barra de publicação em lote. As caixas de seleção ficam nas linhas da tabela
 * e apontam para este formulário pelo atributo `form`, então não há estado de
 * seleção no navegador. "Marcar todos" só liga as caixas dos rascunhos.
 */
export function BulkPublishForm({
  formId,
  action,
  draftCount,
  noun,
}: {
  formId: string;
  action: (state: BulkPublishState, formData: FormData) => Promise<BulkPublishState>;
  draftCount: number;
  noun: string;
}) {
  const [state, formAction] = useActionState<BulkPublishState, FormData>(action, {
    message: null,
    failed: false,
  });
  if (draftCount === 0) return null;
  const toggleAll = (checked: boolean) => {
    document
      .querySelectorAll<HTMLInputElement>(`input[type="checkbox"][form="${formId}"]`)
      .forEach((box) => (box.checked = checked));
  };
  return (
    <form
      id={formId}
      action={formAction}
      className="border-border bg-surface flex flex-wrap items-center gap-3 rounded-xl border p-3 text-sm"
    >
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          className="h-4 w-4"
          onChange={(event) => toggleAll(event.target.checked)}
        />
        Marcar todos os rascunhos ({draftCount})
      </label>
      <PublishSelected noun={noun} />
      {state.message && (
        <p
          role={state.failed ? 'alert' : 'status'}
          className={state.failed ? 'text-red-600' : 'text-emerald-700'}
        >
          {state.message}
        </p>
      )}
    </form>
  );
}

function PublishSelected({ noun }: { noun: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? 'Publicando…' : `Publicar ${noun} marcados`}
    </Button>
  );
}

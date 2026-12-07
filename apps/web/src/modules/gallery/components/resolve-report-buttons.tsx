'use client';

import { useState, useTransition } from 'react';
import { Button } from '@vl6/ui';
import { resolveGalleryMediaReportAction } from '../actions/gallery-report-actions';

export function ResolveReportButtons({ mediaId }: { mediaId: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function decide(decisao: 'manter' | 'remover') {
    if (decisao === 'remover' && !window.confirm('Remover esta foto do Portal?')) return;
    startTransition(async () => {
      const result = await resolveGalleryMediaReportAction(mediaId, decisao);
      setError(result.error);
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button type="button" size="sm" disabled={pending} onClick={() => decide('manter')}>
        Manter e devolver
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={pending}
        onClick={() => decide('remover')}
      >
        Remover
      </Button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}

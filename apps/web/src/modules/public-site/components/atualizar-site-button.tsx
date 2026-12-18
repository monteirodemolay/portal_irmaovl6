'use client';

import { useState, useTransition } from 'react';
import { atualizarSitePublicoAction } from '../actions/site-admin-actions';

/** Força o site a buscar de novo no Wix (o cache normal dura 10 minutos). */
export function AtualizarSiteButton() {
  const [msg, setMsg] = useState<string | null>(null);
  const [pendente, start] = useTransition();
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <button
        type="button"
        disabled={pendente}
        className="border-border rounded-md border px-3 py-2"
        onClick={() => start(async () => setMsg((await atualizarSitePublicoAction()).message))}
      >
        {pendente ? 'Atualizando…' : 'Atualizar o site agora'}
      </button>
      <span className="text-muted">
        {msg ?? 'Use depois de publicar uma matéria direto no Wix.'}
      </span>
    </div>
  );
}

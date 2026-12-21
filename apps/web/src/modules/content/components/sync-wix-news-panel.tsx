'use client';

import { useState, useTransition } from 'react';
import Link from '@/components/link';
import { Button } from '@vl6/ui';
import { syncWixNewsNowAction, type SyncWixNewsActionResult } from '../actions/content-actions';

/**
 * Sincronização com o blog do site VL6. Roda sozinha quando a automação
 * do Wix avisa que um post saiu, confere de novo uma vez por dia no cron
 * `reconcile-news-archive` e pode ser disparada aqui. As matérias entram
 * já publicadas.
 */
export function SyncWixNewsPanel() {
  const [isRunning, startRunning] = useTransition();
  const [result, setResult] = useState<SyncWixNewsActionResult | null>(null);

  function handleRun() {
    startRunning(async () => {
      setResult(await syncWixNewsNowAction());
    });
  }

  return (
    <div className="border-border bg-surface flex flex-col gap-3 rounded-lg border p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium">Sincronização automática com o site VL6</p>
        <Button type="button" variant="outline" size="sm" onClick={handleRun} disabled={isRunning}>
          {isRunning ? 'Buscando…' : 'Buscar agora'}
        </Button>
      </div>
      <p className="text-muted text-xs">
        Todo dia o Portal confere o blog de vl6.com.br e traz, já publicadas, as matérias de
        Notícias e todas as Palavras do Venerável que ainda não estão aqui, cada uma na sua
        editoria, sem duplicar. Quem pode publicar notícias recebe um aviso. Matérias excluídas
        aqui não voltam.
      </p>

      {result && (
        <div className="flex flex-col gap-1.5 text-sm">
          {result.error ? (
            <p className="text-destructive text-xs">{result.error}</p>
          ) : result.imported.length === 0 && result.errors.length === 0 ? (
            <p className="text-muted text-xs">
              Tudo em dia: as {result.newsItems} notícias mais recentes e as{' '}
              {result.palavraItems} Palavras do Venerável do site já estão no Portal.
            </p>
          ) : null}
          <ul className="flex flex-col gap-1.5">
            {result.imported.map((item) => (
              <li key={item.newsId} className="flex items-start gap-2">
                <span className="text-emerald-600">✓</span>
                <span>
                  <Link
                    href={`/admin/conteudo/noticias/${item.newsId}`}
                    className="hover:underline"
                  >
                    {item.titulo}
                  </Link>{' '}
                  <span className="text-muted text-xs">
                    {item.publicado ? 'importada e publicada' : 'importada como rascunho'}
                  </span>
                </span>
              </li>
            ))}
            {result.errors.map((item) => (
              <li key={item.url} className="flex items-start gap-2">
                <span className="text-destructive">✗</span>
                <span className="text-muted">
                  {item.titulo}: {item.message}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

'use client';

import { useState, useTransition } from 'react';
import { PublicationStatusBadge } from '@/components/admin/publication-status-badge';
import type { ContentActionState } from '@/modules/content/actions/content-actions';
import { setWorkspacePublicationAction } from '../actions/publication-workspace-actions';
import { publicationStateOf } from '../lib/publication-status';

export interface EventPublishItem {
  kind: 'news' | 'announcement';
  id: string;
  title: string;
  published: boolean;
  /** Prazo de expiração (aviso), só para mostrar Encerrado. */
  expiresAt?: string | null;
  canPublish: boolean;
  /** Aviso sem a escolha de notificar os Irmãos: abrir e definir antes de publicar. */
  needsNotificationChoice?: boolean;
  href: string;
}

const KIND_LABEL = { news: 'Notícia', announcement: 'Aviso' } as const;

/**
 * Painel de situação do acontecimento: o que já está no Portal, o que ainda é
 * rascunho e o botão para publicar sem sair da ficha. Usa a mesma ação do
 * botão Publicar de cada editor, então permissões e notificações são as mesmas.
 */
export function EventPublishStatus({
  eventId,
  items,
}: {
  eventId: string;
  items: EventPublishItem[];
}) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<ContentActionState>({ error: null });
  if (items.length === 0) return null;

  const publishable = items.filter(
    (item) => !item.published && item.canPublish && !item.needsNotificationChoice,
  );
  const run = (list: EventPublishItem[], published: boolean) =>
    start(async () => {
      const failures: string[] = [];
      for (const item of list) {
        const result = await setWorkspacePublicationAction(eventId, item.kind, item.id, published);
        if (result.error)
          failures.push(`${KIND_LABEL[item.kind]} "${item.title}": ${result.error}`);
      }
      setMessage(
        failures.length
          ? { error: failures.join(' ') }
          : {
              error: null,
              success: published
                ? list.length === 1
                  ? 'Publicado no Portal.'
                  : `${list.length} itens publicados no Portal.`
                : 'Retornado para rascunho.',
            },
      );
    });

  return (
    <section
      id="situacao-publicacao"
      aria-labelledby="situacao-publicacao-titulo"
      className="border-border bg-surface scroll-mt-6 rounded-2xl border p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="situacao-publicacao-titulo" className="text-xl font-semibold">
            Situação de publicação
          </h2>
          <p className="text-muted mt-1 text-sm">
            Rascunho não aparece no Portal. Publique daqui ou abra o texto para revisar.
          </p>
        </div>
        {publishable.length > 1 && (
          <button
            type="button"
            disabled={pending}
            onClick={() => run(publishable, true)}
            className="bg-primary rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          >
            {pending ? 'Publicando…' : `Publicar todos os rascunhos (${publishable.length})`}
          </button>
        )}
      </div>
      <ul className="divide-border mt-4 divide-y">
        {items.map((item) => (
          <li key={`${item.kind}-${item.id}`} className="flex flex-wrap items-center gap-3 py-3">
            <span className="text-muted w-20 text-xs font-semibold uppercase tracking-wide">
              {KIND_LABEL[item.kind]}
            </span>
            <a
              href={item.href}
              className="min-w-0 flex-1 text-sm font-medium underline-offset-2 hover:underline"
            >
              {item.title}
            </a>
            <PublicationStatusBadge
              state={publicationStateOf({
                publicado: item.published,
                dataExpiracao: item.expiresAt ? new Date(item.expiresAt) : null,
              })}
            />
            {item.canPublish &&
              (item.needsNotificationChoice && !item.published ? (
                <a
                  href={item.href}
                  className="border-border inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-semibold"
                >
                  Definir notificação
                </a>
              ) : (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => run([item], !item.published)}
                  className="border-border inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-semibold disabled:opacity-50"
                >
                  {item.published ? 'Retirar do Portal' : 'Publicar'}
                </button>
              ))}
          </li>
        ))}
      </ul>
      {(message.error || message.success) && (
        <p
          role={message.error ? 'alert' : 'status'}
          className={`mt-3 text-sm ${message.error ? 'text-red-600' : 'text-emerald-700'}`}
        >
          {message.error ?? message.success}
        </p>
      )}
    </section>
  );
}

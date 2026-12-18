'use client';

import { useEffect, type ReactNode } from 'react';
import type { BusinessStatKey } from '@vl6/domain';
import { contarAction } from '../actions/business-actions';

/** Link que soma um total (WhatsApp, mensagem) sem guardar quem clicou. */
export function StatLink({
  href,
  pageId,
  chave,
  className,
  children,
  externo = true,
}: {
  href: string;
  pageId: string;
  chave: BusinessStatKey;
  className?: string;
  children: ReactNode;
  externo?: boolean;
}) {
  return (
    <a
      href={href}
      className={className}
      target={externo ? '_blank' : undefined}
      rel={externo ? 'noopener noreferrer' : undefined}
      onClick={() => {
        void contarAction(pageId, chave);
      }}
    >
      {children}
    </a>
  );
}

/** Conta a visita uma vez por sessão do navegador quando a página abre. */
export function ContarVisita({ pageId }: { pageId: string }) {
  useEffect(() => {
    const chave = `vl6b-visita-${pageId}`;
    if (sessionStorage.getItem(chave)) return;
    sessionStorage.setItem(chave, '1');
    void contarAction(pageId, 'visitas');
  }, [pageId]);
  return null;
}

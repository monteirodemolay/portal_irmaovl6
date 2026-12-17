'use client';

import { useEffect } from 'react';

// O aplicativo instalável é do Portal do Irmão. No domínio público o
// registro não acontece: lá /sw.js volta para o Portal e o navegador
// bloqueia, gerando erro para quem só visita o site.
const PUBLIC_HOSTS = new Set(['www.vl6.com.br', 'vl6.com.br']);

/**
 * Registra o Service Worker (public/sw.js) para instalabilidade e leitura
 * offline básica (docs/architecture/10-roadmap.md v1.3 — "PWA completo").
 * `<script>`-less client component em vez de registro inline no `<head>`
 * para evitar bloquear o carregamento inicial da página.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    if (PUBLIC_HOSTS.has(window.location.hostname.toLowerCase())) {
      // Limpa qualquer registro antigo neste domínio, sem tocar no Portal.
      void navigator.serviceWorker
        .getRegistrations()
        .then((registrations) =>
          Promise.all(registrations.map((registration) => registration.unregister())),
        )
        .catch(() => undefined);
      return;
    }

    void navigator.serviceWorker.register('/sw.js');
  }, []);

  return null;
}

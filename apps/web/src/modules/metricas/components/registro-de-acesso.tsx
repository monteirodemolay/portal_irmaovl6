'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';

const CHAVE_VISITA = 'vl6-visita';
const CHAVE_DIA = 'vl6-ultimo-dia';

function hoje(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
}

/**
 * Avisa as Métricas a cada página aberta. Não guarda identificador nenhum:
 * "nova visita" e "primeira vez hoje" são decididas no próprio aparelho.
 */
export function RegistroDeAcesso() {
  const pathname = usePathname();
  const ultimo = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || pathname === ultimo.current) return;
    if (pathname.startsWith('/api/') || pathname.startsWith('/offline')) return;
    ultimo.current = pathname;

    let novaVisita = false;
    let novoVisitanteHoje = false;
    let origem: string | null = null;
    try {
      if (!sessionStorage.getItem(CHAVE_VISITA)) {
        sessionStorage.setItem(CHAVE_VISITA, '1');
        novaVisita = true;
        if (document.referrer) {
          const host = new URL(document.referrer).hostname;
          if (host !== window.location.hostname) origem = host;
        }
      }
      const dia = hoje();
      if (localStorage.getItem(CHAVE_DIA) !== dia) {
        localStorage.setItem(CHAVE_DIA, dia);
        novoVisitanteHoje = true;
      }
    } catch {
      // Navegação privada sem armazenamento: conta só a página.
    }

    const corpo = JSON.stringify({ caminho: pathname, novaVisita, novoVisitanteHoje, origem });
    try {
      const blob = new Blob([corpo], { type: 'application/json' });
      if (!navigator.sendBeacon?.('/api/metricas/acesso', blob)) {
        void fetch('/api/metricas/acesso', {
          method: 'POST',
          body: corpo,
          headers: { 'content-type': 'application/json' },
          keepalive: true,
        }).catch(() => undefined);
      }
    } catch {
      // ignora
    }
  }, [pathname]);

  return null;
}

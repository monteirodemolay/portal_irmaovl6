'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { canalDoLink } from '../lib/canais';

const CHAVE_VISITA = 'vl6-visita';
const CHAVE_DIA = 'vl6-ultimo-dia';
const CHAVE_FILA = 'vl6-metricas-fila';
/** Envia antes de juntar páginas demais, para uma aba esquecida aberta não perder tudo. */
const MAXIMO_NA_FILA = 15;
const ENDERECO = '/api/metricas/acesso';

interface Fila {
  paginas: Array<{ caminho: string; em: number }>;
  novaVisita: boolean;
  novoVisitanteHoje: boolean;
  origem: string | null;
  /** Marca de origem do link (?origem= ou utm_source), quando houver. */
  marca: string | null;
  /** Cliques de contato desde o último envio, por canal. */
  contatos: Record<string, number>;
}

function hoje(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
}

function filaVazia(): Fila {
  return {
    paginas: [],
    novaVisita: false,
    novoVisitanteHoje: false,
    origem: null,
    marca: null,
    contatos: {},
  };
}

/** Cópia em memória, para quando o navegador não deixa guardar (navegação privada). */
let memoria: Fila = filaVazia();

function lerFila(): Fila {
  try {
    const bruto = sessionStorage.getItem(CHAVE_FILA);
    return bruto ? { ...filaVazia(), ...(JSON.parse(bruto) as Partial<Fila>) } : filaVazia();
  } catch {
    return { ...memoria, paginas: [...memoria.paginas], contatos: { ...memoria.contatos } };
  }
}

function guardarFila(fila: Fila) {
  memoria = fila;
  try {
    sessionStorage.setItem(CHAVE_FILA, JSON.stringify(fila));
  } catch {
    // Fica só na memória.
  }
}

/** Manda as páginas juntadas de uma vez e limpa a fila. */
function enviarFila(fila: Fila) {
  if (fila.paginas.length === 0 && Object.keys(fila.contatos ?? {}).length === 0) return;
  guardarFila(filaVazia());
  const corpo = JSON.stringify(fila);
  try {
    const blob = new Blob([corpo], { type: 'application/json' });
    if (!navigator.sendBeacon?.(ENDERECO, blob)) {
      void fetch(ENDERECO, {
        method: 'POST',
        body: corpo,
        headers: { 'content-type': 'application/json' },
        keepalive: true,
      }).catch(() => undefined);
    }
  } catch {
    // ignora
  }
}

function contarContato(canal: string) {
  const fila = lerFila();
  fila.contatos = { ...fila.contatos, [canal]: (fila.contatos?.[canal] ?? 0) + 1 };
  // Envia na hora: o link de contato costuma tirar a pessoa da página.
  enviarFila(fila);
}

/**
 * Junta as páginas abertas na visita e avisa as Métricas de uma vez, quando
 * a pessoa sai da aba (ou a cada 15 páginas). Não guarda identificador
 * nenhum: "nova visita" e "primeira vez hoje" são decididas no aparelho.
 */
export function RegistroDeAcesso() {
  const pathname = usePathname();
  const ultimo = useRef<string | null>(null);

  useEffect(() => {
    const aoSair = () => {
      if (document.visibilityState === 'hidden') enviarFila(lerFila());
    };
    const aoFechar = () => enviarFila(lerFila());
    const aoClicar = (e: MouseEvent) => {
      const alvo = e.target instanceof Element ? e.target.closest('a[href]') : null;
      const canal = alvo ? canalDoLink(alvo.getAttribute('href') ?? '') : null;
      if (canal) contarContato(canal);
    };
    const aoEnviar = (e: SubmitEvent) => {
      const form = e.target instanceof HTMLFormElement ? e.target : null;
      if (form?.dataset.contato === 'formulario') contarContato('Formulário');
    };
    document.addEventListener('visibilitychange', aoSair);
    window.addEventListener('pagehide', aoFechar);
    document.addEventListener('click', aoClicar, true);
    document.addEventListener('submit', aoEnviar, true);
    return () => {
      document.removeEventListener('visibilitychange', aoSair);
      window.removeEventListener('pagehide', aoFechar);
      document.removeEventListener('click', aoClicar, true);
      document.removeEventListener('submit', aoEnviar, true);
    };
  }, []);

  useEffect(() => {
    if (!pathname || pathname === ultimo.current) return;
    if (pathname.startsWith('/api/') || pathname.startsWith('/offline')) return;
    ultimo.current = pathname;

    const fila = lerFila();
    try {
      if (!sessionStorage.getItem(CHAVE_VISITA)) {
        sessionStorage.setItem(CHAVE_VISITA, '1');
        fila.novaVisita = true;
        const busca = new URLSearchParams(window.location.search);
        const marca = busca.get('origem') ?? busca.get('utm_source');
        if (marca) fila.marca = marca.slice(0, 40);
        if (document.referrer) {
          const host = new URL(document.referrer).hostname;
          if (host !== window.location.hostname) fila.origem = host;
        }
      }
      const dia = hoje();
      if (localStorage.getItem(CHAVE_DIA) !== dia) {
        localStorage.setItem(CHAVE_DIA, dia);
        fila.novoVisitanteHoje = true;
      }
    } catch {
      // Navegação privada sem armazenamento: conta só a página.
    }

    fila.paginas.push({ caminho: pathname, em: Date.now() });
    if (fila.paginas.length >= MAXIMO_NA_FILA) enviarFila(fila);
    else guardarFila(fila);
  }, [pathname]);

  return null;
}

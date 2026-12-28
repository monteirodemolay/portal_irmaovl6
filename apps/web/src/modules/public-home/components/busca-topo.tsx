'use client';

import Link from '@/components/link';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { normalizeForSearch } from '@vl6/shared';
import {
  BUSCA_PATH,
  buscarPaginas,
  juntarGrupos,
  MINIMO_PARA_BUSCAR,
  palavrasDoTermo,
  type GrupoBusca,
  type RespostaBusca,
} from '../lib/busca-site';
import type { SiteSessao } from '../lib/site-session';

const ESPERA_MS = 350;

export function IconeLupa({ tamanho = 20 }: { tamanho?: number }) {
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="M16.5 16.5L21 21" />
    </svg>
  );
}

/** Marca, no título, as palavras que combinam com o que foi digitado. */
function TituloMarcado({ titulo, palavras }: { titulo: string; palavras: string[] }) {
  return (
    <>
      {titulo.split(/(\s+)/).map((parte, indice) => {
        const limpa = normalizeForSearch(parte);
        const marcada = limpa && palavras.some((p) => p.length > 1 && limpa.includes(p));
        return marcada ? <mark key={indice}>{parte}</mark> : parte;
      })}
    </>
  );
}

/**
 * Painel da lupa (opção com a lupa ao lado do Menu, 28/12/2026): abre
 * logo abaixo do topo, como o menu. As páginas aparecem na hora; notícias
 * e, com login, o que há no Portal vêm do servidor a partir da terceira
 * letra, depois de uma pequena pausa na digitação.
 */
export function BuscaTopo({
  sessao,
  aoEntrar,
}: {
  sessao: SiteSessao | null;
  /** Sem login: fecha a busca e abre o login em pop-up. */
  aoEntrar: () => void;
}) {
  const [termo, setTermo] = useState('');
  const [remoto, setRemoto] = useState<{ termo: string; resposta: RespostaBusca } | null>(null);
  const [falhou, setFalhou] = useState(false);
  const campoRef = useRef<HTMLInputElement>(null);
  const guardadas = useRef(new Map<string, RespostaBusca>());

  const limpo = termo.trim();
  const palavras = useMemo(() => palavrasDoTermo(limpo), [limpo]);
  const vaiAoServidor = palavras.join('').length >= MINIMO_PARA_BUSCAR && !sessao?.plataforma;

  useEffect(() => {
    campoRef.current?.focus();
  }, []);

  useEffect(() => {
    setFalhou(false);
    if (!vaiAoServidor) return;
    const pronta = guardadas.current.get(limpo);
    if (pronta) {
      setRemoto({ termo: limpo, resposta: pronta });
      return;
    }
    const controle = new AbortController();
    const espera = window.setTimeout(async () => {
      try {
        const res = await fetch(`${BUSCA_PATH}?q=${encodeURIComponent(limpo)}`, {
          signal: controle.signal,
        });
        if (!res.ok) throw new Error('Busca indisponível.');
        const resposta = (await res.json()) as RespostaBusca;
        if (!resposta.incompleto) guardadas.current.set(limpo, resposta);
        setRemoto({ termo: limpo, resposta });
      } catch {
        if (!controle.signal.aborted) setFalhou(true);
      }
    }, ESPERA_MS);
    return () => {
      window.clearTimeout(espera);
      controle.abort();
    };
  }, [limpo, vaiAoServidor]);

  const chegou = vaiAoServidor && remoto?.termo === limpo ? remoto.resposta : null;
  const procurando = vaiAoServidor && !chegou && !falhou;
  const grupos: GrupoBusca[] = limpo
    ? juntarGrupos(buscarPaginas(sessao, limpo), chegou?.grupos ?? [])
    : [];
  const total = grupos.reduce((soma, grupo) => soma + grupo.itens.length, 0);

  const aviso = !limpo
    ? sessao?.plataforma
      ? 'Digite o nome de uma página.'
      : sessao?.liberado
        ? 'Digite o nome de um Irmão, evento, livro, notícia ou página.'
        : 'Digite o nome de uma página, notícia ou Palavra do Venerável.'
    : procurando
      ? 'Procurando…'
      : falhou || chegou?.incompleto
        ? 'Parte da busca não respondeu. Tente de novo em instantes.'
        : total === 0
          ? palavras.join('').length < MINIMO_PARA_BUSCAR
            ? 'Continue digitando.'
            : `Nada encontrado para “${limpo}”.`
          : `${total} ${total === 1 ? 'resultado' : 'resultados'}`;

  function aoEnviar(event: FormEvent) {
    event.preventDefault();
    // No celular, Enter só recolhe o teclado: a busca já acontece sozinha.
    campoRef.current?.blur();
  }

  return (
    <div id="busca-do-site" className="site-busca" role="search">
      <form onSubmit={aoEnviar} className="site-busca-campo">
        <IconeLupa />
        <input
          ref={campoRef}
          type="search"
          value={termo}
          onChange={(event) => setTermo(event.target.value)}
          placeholder="Buscar"
          aria-label="Buscar no Site e no Portal"
          enterKeyHint="search"
          autoComplete="off"
          maxLength={80}
        />
      </form>
      <p className="site-busca-aviso" aria-live="polite">
        {aviso}
      </p>
      <div className="site-busca-grupos">
        {grupos.map((grupo) => (
          <section key={grupo.titulo} aria-label={grupo.titulo}>
            <h2>{grupo.titulo}</h2>
            {grupo.itens.map((item) => (
              <Link key={item.href} href={item.href}>
                <span className="vl6-nav-titulo">
                  <TituloMarcado titulo={item.titulo} palavras={palavras} />
                </span>
                {item.detalhe ? <span className="vl6-nav-sub">{item.detalhe}</span> : null}
              </Link>
            ))}
          </section>
        ))}
        {limpo && !sessao ? (
          <section aria-label="Portal do Irmão">
            <h2>Portal do Irmão</h2>
            <button type="button" onClick={aoEntrar}>
              <span className="vl6-nav-titulo">Entrar para buscar no Portal</span>
              <span className="vl6-nav-sub">
                Irmãos, agenda, Biblioteca e Memória, só com login
              </span>
            </button>
          </section>
        ) : null}
      </div>
    </div>
  );
}

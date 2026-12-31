'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { PublicBiographyView } from '../lib/public-biography-view';
import { ExVeneravelFicha, ExVeneravelTopo } from './ex-veneravel-ficha';
import { ExVeneravelLink } from './ex-veneravel-link';
import { FotoPublica } from './foto-publica';

function normalize(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/** Década em que o Irmão conduziu a Loja pela primeira vez, a da posição dele na linha. */
function decadaDe(bio: PublicBiographyView): string {
  return bio.decadas[0]!;
}

/**
 * Galeria de Honra dos Ex-Veneráveis, dentro de Gestões, no modelo da
 * linha do tempo escolhido por Luís em 31/12/2026: uma Gestão liga-se à
 * outra pelo fio dourado, com a foto ao lado do nome. Tocar no Irmão abre
 * a ficha em pop-up, com o endereço da página dele: dá para copiar,
 * recarregar e voltar pelo botão do aparelho.
 */
export function GaleriaDeHonra({
  bios,
  irmaoLogado,
  comMais = [],
  buscaInicial = '',
}: {
  bios: PublicBiographyView[];
  irmaoLogado: boolean;
  /** Quem tem cargos, matérias ou Comissões além do que cabe no pop-up. */
  comMais?: string[];
  buscaInicial?: string;
}) {
  const [busca, setBusca] = useState(buscaInicial);
  const [aberto, setAberto] = useState<string | null>(null);
  // Quantas fichas foram abertas em sequência, para o X voltar à Galeria.
  const nivel = useRef(0);
  const janela = useRef<HTMLDialogElement>(null);
  const rolagem = useRef<HTMLDivElement>(null);

  const termo = normalize(busca.trim());
  const decadas = useMemo(() => {
    const visiveis = bios.filter((bio) => {
      const texto = normalize(
        [
          bio.nome,
          bio.vida?.profissao,
          bio.datas?.cidadeNatal,
          ...bio.gestoes.flatMap((gestao) => [
            gestao.nome,
            ...gestao.vigilantes.map((vigilante) => vigilante.nome),
          ]),
        ]
          .filter(Boolean)
          .join(' '),
      );
      return !termo || texto.includes(termo);
    });
    const grupos = new Map<string, PublicBiographyView[]>();
    for (const bio of visiveis) {
      grupos.set(decadaDe(bio), [...(grupos.get(decadaDe(bio)) ?? []), bio]);
    }
    return [...grupos.entries()].sort(([a], [b]) => Number(b) - Number(a));
  }, [bios, termo]);

  const indice = bios.findIndex((bio) => bio.slug === aberto);
  const bio = bios[indice] ?? null;

  useEffect(() => {
    const aoVoltar = (event: PopStateEvent) => {
      nivel.current = event.state?.vl6Nivel ?? 0;
      setAberto(event.state?.vl6Ficha ?? null);
    };
    window.addEventListener('popstate', aoVoltar);
    return () => window.removeEventListener('popstate', aoVoltar);
  }, []);

  useEffect(() => {
    if (!bio) return;
    if (!janela.current?.open) janela.current?.showModal();
    rolagem.current?.scrollTo(0, 0);
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [bio]);

  function abrir(slug: string, href: string) {
    nivel.current += 1;
    window.history.pushState({ vl6Ficha: slug, vl6Nivel: nivel.current }, '', href);
    setAberto(slug);
  }

  function fechar() {
    if (nivel.current > 0) window.history.go(-nivel.current);
    else setAberto(null);
  }

  return (
    <>
      <form className="vl6-bio-busca" role="search" onSubmit={(event) => event.preventDefault()}>
        <input
          type="search"
          value={busca}
          onChange={(event) => setBusca(event.target.value)}
          placeholder="Nome, ano, Vigilante ou cidade"
          aria-label="Buscar na Galeria de Honra"
        />
      </form>
      {decadas.length > 1 ? (
        <nav className="vl6-decadas" aria-label="Décadas">
          {decadas.map(([decada]) => (
            <a key={decada} href={`#decada-${decada}`}>
              {decada}
            </a>
          ))}
        </nav>
      ) : null}
      {decadas.length === 0 ? (
        <p className="vl6-lead" role="status">
          Nenhum Ex-Venerável encontrado com essa busca.
        </p>
      ) : null}
      <div className="vl6-corrente">
        {decadas.map(([decada, irmaos]) => (
          <section key={decada} id={`decada-${decada}`} className="vl6-corrente-decada vl6-ancora">
            <h3 className="vl6-h3">Década de {decada}</h3>
            <ul>
              {irmaos.map((item) => (
                <li key={item.slug}>
                  <ExVeneravelLink
                    slug={item.slug}
                    onAbrir={abrir}
                    className="vl6-card vl6-elo vl6-elo-liga"
                  >
                    <FotoPublica nome={item.nome} fotoUrl={item.fotoUrl} className="vl6-exv-foto" />
                    <span className="vl6-elo-texto">
                      <span className="vl6-pessoa-cargo">
                        Gestão {item.gestoes.map((gestao) => gestao.nome).join(' e ')}
                      </span>
                      <span className="vl6-exv-nome">{item.nome}</span>
                      {item.vida?.profissao ? (
                        <span className="vl6-bio-note">{item.vida.profissao}</span>
                      ) : null}
                      {item.inMemoriam ? <span className="vl6-bio-mem">In Memoriam</span> : null}
                    </span>
                  </ExVeneravelLink>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {bio ? (
        <dialog
          ref={janela}
          className="vl6-ficha-janela"
          aria-labelledby="ficha-ex-veneravel"
          onCancel={(event) => {
            event.preventDefault();
            fechar();
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) fechar();
          }}
        >
          <button type="button" className="vl6-ficha-fechar" aria-label="Fechar" onClick={fechar}>
            ×
          </button>
          <div ref={rolagem} className="vl6-ficha-rolagem">
            <ExVeneravelTopo bio={bio} titulo="h2" tituloId="ficha-ex-veneravel" />
            <ExVeneravelFicha
              bio={bio}
              anterior={bios[indice + 1] ?? null}
              posterior={bios[indice - 1] ?? null}
              irmaoLogado={irmaoLogado}
              onAbrir={abrir}
            />
            {comMais.includes(bio.slug) ? (
              <p className="mt-6 text-center">
                {/* Endereço igual ao do pop-up: só o carregamento inteiro troca a tela. */}
                <a href={`/inicio/ex-veneraveis/${bio.slug}`} className="vl6-btn">
                  Ver tudo desta Gestão
                </a>
              </p>
            ) : null}
          </div>
        </dialog>
      ) : null}
    </>
  );
}

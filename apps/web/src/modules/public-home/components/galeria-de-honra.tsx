'use client';

import Link from '@/components/link';
import { useMemo, useState } from 'react';
import type { PublicBiographyView } from '../lib/public-biography-view';
import { FotoPublica } from './foto-publica';

function normalize(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Galeria de Honra dos Ex-Veneráveis, dentro de Gestões (Luís,
 * 31/12/2026): retratos do mesmo tamanho, em ordem de Gestão. Quem
 * presidiu duas vezes aparece uma vez, com as duas. Cada retrato abre a
 * página própria do Irmão, com a história e a Gestão dele.
 */
export function GaleriaDeHonra({
  bios,
  buscaInicial = '',
}: {
  bios: PublicBiographyView[];
  buscaInicial?: string;
}) {
  const [busca, setBusca] = useState(buscaInicial);
  const [decada, setDecada] = useState('');
  const decadas = useMemo(
    () => [...new Set(bios.flatMap((bio) => bio.decadas))].sort().reverse(),
    [bios],
  );
  const termo = normalize(busca.trim());
  const visiveis = bios.filter((bio) => {
    const texto = normalize(
      [
        bio.nome,
        bio.vida?.profissao,
        bio.datas?.cidadeNatal,
        ...bio.gestoes.flatMap((gestao) => [gestao.nome, ...gestao.vigilantes]),
      ]
        .filter(Boolean)
        .join(' '),
    );
    return (!termo || texto.includes(termo)) && (!decada || bio.decadas.includes(decada));
  });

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
        <select
          value={decada}
          onChange={(event) => setDecada(event.target.value)}
          aria-label="Década"
        >
          <option value="">Todas as décadas</option>
          {decadas.map((item) => (
            <option key={item} value={item}>
              Década de {item}
            </option>
          ))}
        </select>
      </form>
      {visiveis.length === 0 ? (
        <p className="vl6-lead" role="status">
          Nenhum Ex-Venerável encontrado com essa busca.
        </p>
      ) : null}
      <ul className="vl6-exv-grid">
        {visiveis.map((bio) => (
          <li key={bio.slug} className="vl6-card vl6-lift min-w-0 overflow-hidden">
            <Link href={`/inicio/ex-veneraveis/${bio.slug}`} className="block h-full">
              <FotoPublica nome={bio.nome} fotoUrl={bio.fotoUrl} className="vl6-exv-foto" />
              <span className="vl6-exv-texto">
                <span className="vl6-pessoa-cargo">
                  Gestão {bio.gestoes.map((gestao) => gestao.nome).join(' e ')}
                </span>
                <span className="vl6-exv-nome">{bio.nome}</span>
                {bio.vida?.profissao ? (
                  <span className="text-[13px] leading-snug text-[#5f5a4b]">
                    {bio.vida.profissao}
                  </span>
                ) : null}
                {bio.inMemoriam ? <span className="vl6-bio-mem">In Memoriam</span> : null}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

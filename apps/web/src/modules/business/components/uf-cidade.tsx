'use client';

import { useEffect, useState } from 'react';
import { UFS } from '@/lib/business/ufs';
import { ajuda, campo, rotulo } from './ui';

const OUTRA = '__outra__';
const cache = new Map<string, string[]>();

function normalizar(v: string): string {
  return v
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** Evento usado pela busca de CNPJ para preencher UF e cidade. */
export const EVENTO_UF_CIDADE = 'vl6b:uf-cidade';

/**
 * UF primeiro e, depois, as cidades daquele Estado (lista do IBGE).
 * Se a cidade não estiver na lista, "Outra cidade" abre um campo para
 * digitar.
 */
export function UfCidade({
  uf: ufInicial,
  cidade: cidadeInicial,
  nomeUf = 'uf',
  nomeCidade = 'cidade',
}: {
  uf?: string | null;
  cidade?: string | null;
  nomeUf?: string;
  nomeCidade?: string;
}) {
  const [uf, setUf] = useState(ufInicial || 'GO');
  const [cidades, setCidades] = useState<string[]>(cache.get(ufInicial || 'GO') ?? []);
  const [cidade, setCidade] = useState(cidadeInicial ?? '');
  const [outra, setOutra] = useState(false);
  const [carregando, setCarregando] = useState(false);

  useEffect(() => {
    let vivo = true;
    const pronto = cache.get(uf);
    if (pronto) {
      setCidades(pronto);
      return;
    }
    setCarregando(true);
    fetch(`/api/business/municipios?uf=${encodeURIComponent(uf)}`)
      .then((r) => (r.ok ? r.json() : { cidades: [] }))
      .then((d: { cidades?: string[] }) => {
        const lista = d.cidades ?? [];
        cache.set(uf, lista);
        if (vivo) setCidades(lista);
      })
      .catch(() => vivo && setCidades([]))
      .finally(() => vivo && setCarregando(false));
    return () => {
      vivo = false;
    };
  }, [uf]);

  // Cidade salva que não está na lista do IBGE abre direto em "Outra".
  useEffect(() => {
    if (!cidade || cidades.length === 0) return;
    const achada = cidades.find((c) => normalizar(c) === normalizar(cidade));
    if (achada && achada !== cidade) setCidade(achada);
    if (!achada) setOutra(true);
  }, [cidades, cidade]);

  useEffect(() => {
    function preencher(e: Event) {
      const d = (e as CustomEvent<{ uf?: string | null; cidade?: string | null }>).detail;
      if (d.uf && UFS.some((u) => u.sigla === d.uf)) setUf(d.uf);
      if (d.cidade) {
        setOutra(false);
        setCidade(d.cidade);
      }
    }
    window.addEventListener(EVENTO_UF_CIDADE, preencher);
    return () => window.removeEventListener(EVENTO_UF_CIDADE, preencher);
  }, []);

  return (
    <>
      <label className={rotulo}>
        Estado (UF)
        <select
          name={nomeUf}
          value={uf}
          onChange={(e) => {
            setUf(e.target.value);
            setCidade('');
            setOutra(false);
          }}
          className={campo}
        >
          {UFS.map((u) => (
            <option key={u.sigla} value={u.sigla}>
              {u.sigla}, {u.nome}
            </option>
          ))}
        </select>
      </label>
      <label className={rotulo}>
        Cidade
        {outra ? (
          <>
            <input
              name={nomeCidade}
              value={cidade}
              onChange={(e) => setCidade(e.target.value)}
              className={campo}
              placeholder="Digite o nome da cidade"
              autoFocus
            />
            <button
              type="button"
              onClick={() => {
                setOutra(false);
                setCidade('');
              }}
              className="justify-self-start text-xs font-bold text-[#8a6a1f] underline"
            >
              Voltar para a lista
            </button>
          </>
        ) : (
          <select
            name={nomeCidade}
            value={cidade}
            onChange={(e) => {
              if (e.target.value === OUTRA) {
                setOutra(true);
                setCidade('');
              } else setCidade(e.target.value);
            }}
            className={campo}
            disabled={carregando}
          >
            <option value="">{carregando ? 'Carregando cidades…' : 'Escolha a cidade'}</option>
            {cidades.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
            <option value={OUTRA}>Outra cidade (digitar)</option>
          </select>
        )}
        <span className={ajuda}>Escolha primeiro o Estado; a lista mostra as cidades dele.</span>
      </label>
    </>
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';
import { ajuda, campo, rotulo } from './ui';

interface Sugestao {
  termo: string;
  codigo: string;
  ocupacao: string;
  sinonimo: boolean;
}

/**
 * Profissão pela lista oficial (CBO), com sinônimos. Se não achar, o Irmão
 * escolhe "Outra" e o texto dele vale como está (a Administração liga à
 * CBO depois). Grava `nome` (texto) e `nomeCbo` (código ou vazio).
 */
export function CboInput({
  nome,
  nomeCbo,
  valorInicial,
  codigoInicial,
  label,
  placeholder = 'Comece a digitar: advogado, médico, professor…',
  obrigatorio = true,
}: {
  nome: string;
  nomeCbo: string;
  valorInicial?: string | null;
  codigoInicial?: string | null;
  label: string;
  placeholder?: string;
  obrigatorio?: boolean;
}) {
  const [valor, setValor] = useState(valorInicial ?? '');
  const [codigo, setCodigo] = useState(codigoInicial ?? '');
  const [itens, setItens] = useState<Sugestao[]>([]);
  const [aberto, setAberto] = useState(false);
  const ultimo = useRef('');

  useEffect(() => {
    const q = valor.trim();
    if (!aberto || q.length < 2 || q === ultimo.current) return;
    const t = setTimeout(async () => {
      ultimo.current = q;
      try {
        const r = await fetch(`/api/business/cbo?q=${encodeURIComponent(q)}`);
        if (r.ok) setItens(((await r.json()) as { itens: Sugestao[] }).itens);
      } catch {
        setItens([]);
      }
    }, 220);
    return () => clearTimeout(t);
  }, [valor, aberto]);

  return (
    <div className="relative grid min-w-0 gap-1">
      <label className={rotulo}>
        {label}
        <input
          className={campo}
          value={valor}
          name={nome}
          required={obrigatorio}
          autoComplete="off"
          placeholder={placeholder}
          onFocus={() => setAberto(true)}
          onChange={(e) => {
            setValor(e.target.value);
            setCodigo('');
            setAberto(true);
          }}
          role="combobox"
          aria-expanded={aberto && valor.trim().length >= 2}
          aria-autocomplete="list"
        />
      </label>
      <input type="hidden" name={nomeCbo} value={codigo} />
      {aberto && valor.trim().length >= 2 && (
        <ul
          role="listbox"
          className="z-20 max-h-72 overflow-y-auto rounded-2xl border border-[#e7dfca] bg-white shadow-[0_18px_40px_rgba(11,31,58,0.14)]"
        >
          {itens.map((i) => (
            <li key={`${i.codigo}-${i.termo}`}>
              <button
                type="button"
                className="flex min-h-11 w-full flex-col items-start px-3 py-2 text-left text-sm hover:bg-[#f7f1df]"
                onClick={() => {
                  setValor(i.termo);
                  setCodigo(i.codigo);
                  setAberto(false);
                }}
              >
                <span className="font-bold text-[#0b1f3a]">{i.termo}</span>
                <span className="text-xs text-[#5b6472]">
                  CBO {i.codigo}
                  {i.sinonimo ? ` · sinônimo de ${i.ocupacao}` : ''}
                </span>
              </button>
            </li>
          ))}
          <li>
            <button
              type="button"
              className="min-h-11 w-full px-3 py-2 text-left text-sm font-extrabold text-[#8a6d2f] hover:bg-[#f7f1df]"
              onClick={() => {
                setCodigo('');
                setAberto(false);
              }}
            >
              Outra: usar “{valor.trim()}” como escrevi
            </button>
          </li>
        </ul>
      )}
      <span className={ajuda}>
        {codigo
          ? `Da lista oficial de ocupações do Brasil (CBO ${codigo}).`
          : 'Lista oficial de ocupações do Brasil (CBO), com sinônimos. Não achou? Escolha "Outra".'}
      </span>
    </div>
  );
}

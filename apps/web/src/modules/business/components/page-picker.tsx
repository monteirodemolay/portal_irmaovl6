'use client';

import { useEffect, useRef, useState } from 'react';
import { ajuda, campo, etiqueta, etiquetaAzul, rotulo } from './ui';

interface PaginaAchada {
  id: string;
  nome: string;
  tipo: string;
  cidade: string | null;
  irmaos: number;
  unidades: Array<{ id: string; nome: string }>;
}

/**
 * "Onde?": escolhe uma página que já existe (evita duplicidade, mostrando
 * "Encontramos uma página parecida") ou cadastra o local na hora.
 * Grava `pageId` ou `novoLocalNome`, e `unidadeId` quando o órgão tem unidades.
 */
export function PagePicker({
  inicialId,
  inicialNome,
  label = 'Onde?',
  placeholder = 'Nome da empresa, órgão, hospital ou escola',
  permitirSemLocal = true,
}: {
  inicialId?: string | null;
  inicialNome?: string | null;
  label?: string;
  placeholder?: string;
  permitirSemLocal?: boolean;
}) {
  const [texto, setTexto] = useState(inicialNome ?? '');
  const [pageId, setPageId] = useState(inicialId ?? '');
  const [novo, setNovo] = useState(false);
  const [semLocal, setSemLocal] = useState(false);
  const [itens, setItens] = useState<PaginaAchada[]>([]);
  const [escolhida, setEscolhida] = useState<PaginaAchada | null>(null);
  const [unidadeId, setUnidadeId] = useState('');
  const ultimo = useRef('');

  useEffect(() => {
    const q = texto.trim();
    if (pageId || q.length < 2 || q === ultimo.current) return;
    const t = setTimeout(async () => {
      ultimo.current = q;
      try {
        const r = await fetch(`/api/business/paginas?q=${encodeURIComponent(q)}`);
        if (r.ok) setItens(((await r.json()) as { itens: PaginaAchada[] }).itens);
      } catch {
        setItens([]);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [texto, pageId]);

  return (
    <div className="grid min-w-0 gap-2">
      <label className={rotulo}>
        {label}
        <input
          className={campo}
          value={texto}
          disabled={semLocal}
          placeholder={placeholder}
          autoComplete="off"
          onChange={(e) => {
            setTexto(e.target.value);
            setPageId('');
            setEscolhida(null);
            setNovo(false);
          }}
        />
      </label>
      <input type="hidden" name="pageId" value={semLocal ? '' : pageId} />
      <input
        type="hidden"
        name="novoLocalNome"
        value={!semLocal && novo && !pageId ? texto.trim() : ''}
      />
      <input type="hidden" name="unidadeId" value={unidadeId} />

      {!pageId && !novo && !semLocal && texto.trim().length >= 2 && (
        <div className="grid gap-2 rounded-2xl bg-[#fff6dc] p-3">
          {itens.length > 0 && (
            <p className="text-sm font-extrabold text-[#0b1f3a]">
              Encontramos{' '}
              {itens.length === 1 ? '1 página parecida' : `${itens.length} páginas parecidas`}
            </p>
          )}
          {itens.map((p) => (
            <button
              key={p.id}
              type="button"
              className="flex min-h-11 flex-wrap items-center gap-2 rounded-2xl bg-white px-3 py-2 text-left text-sm hover:bg-[#f7f1df]"
              onClick={() => {
                setPageId(p.id);
                setTexto(p.nome);
                setEscolhida(p);
              }}
            >
              <span className="font-bold text-[#0b1f3a]">{p.nome}</span>
              <span className={etiquetaAzul}>{p.tipo}</span>
              <span className="text-xs text-[#5b6472]">
                {p.cidade ?? ''} {p.irmaos ? `· ${p.irmaos} Irmão(s)` : ''}
              </span>
            </button>
          ))}
          <button
            type="button"
            className="text-left text-sm font-extrabold text-[#8a6d2f] underline"
            onClick={() => setNovo(true)}
          >
            + É outro lugar: cadastrar “{texto.trim()}”
          </button>
        </div>
      )}
      {pageId && (
        <p className="flex flex-wrap items-center gap-2 text-sm">
          <span className={etiqueta}>Vinculado a {texto}</span>
          <button
            type="button"
            className="font-bold text-[#8a1c1c] underline"
            onClick={() => {
              setPageId('');
              setEscolhida(null);
            }}
          >
            trocar
          </button>
        </p>
      )}
      {novo && !pageId && (
        <p className={ajuda}>
          A página “{texto.trim()}” será criada agora. Você completa a vitrine depois.
        </p>
      )}
      {escolhida && escolhida.unidades.length > 0 && (
        <label className={rotulo}>
          Unidade
          <select
            className={campo}
            value={unidadeId}
            onChange={(e) => setUnidadeId(e.target.value)}
          >
            <option value="">Sede ou não se aplica</option>
            {escolhida.unidades.map((u) => (
              <option key={u.id} value={u.id}>
                {u.nome}
              </option>
            ))}
          </select>
        </label>
      )}
      {permitirSemLocal && (
        <label className="flex min-h-11 items-center gap-2 text-sm font-bold text-[#43536b]">
          <input
            type="checkbox"
            checked={semLocal}
            onChange={(e) => setSemLocal(e.target.checked)}
            className="h-5 w-5"
          />
          Por conta própria, sem local fixo
        </label>
      )}
    </div>
  );
}

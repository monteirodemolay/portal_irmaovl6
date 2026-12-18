'use client';

import { useState } from 'react';
import { ajuda, botaoSecundario, campo } from './ui';

export interface CampoLista {
  chave: string;
  rotulo: string;
  placeholder?: string;
  tipo?: 'texto' | 'select' | 'area';
  opcoes?: Array<{ valor: string; rotulo: string }>;
  largo?: boolean;
}

type Linha = Record<string, string> & { id: string };

function novoId(): string {
  return `n${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Lista editável (registros, equipe, produtos, formação…). Envia tudo
 * como JSON num campo escondido; o servidor valida item por item.
 */
export function ListEditor({
  nome,
  campos,
  inicial,
  rotuloAdicionar,
  dica,
  max = 30,
}: {
  nome: string;
  campos: CampoLista[];
  inicial: ReadonlyArray<object>;
  rotuloAdicionar: string;
  dica?: string;
  max?: number;
}) {
  const [linhas, setLinhas] = useState<Linha[]>(() =>
    inicial.map((obj) => {
      const item = obj as Record<string, unknown>;
      const linha: Linha = { id: typeof item.id === 'string' ? item.id : novoId() };
      for (const c of campos) {
        const v = item[c.chave];
        linha[c.chave] = v === null || v === undefined ? '' : String(v);
      }
      return linha;
    }),
  );

  const vazia = (): Linha => {
    const l: Linha = { id: novoId() };
    for (const c of campos) l[c.chave] = c.opcoes?.[0]?.valor ?? '';
    return l;
  };

  return (
    <div className="grid min-w-0 gap-3">
      <input type="hidden" name={nome} value={JSON.stringify(linhas)} />
      {linhas.map((linha, indice) => (
        <div
          key={linha.id}
          className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2 rounded-2xl border border-[#e7dfca] bg-[#fffdf7] p-3 sm:grid-cols-2"
        >
          {campos.map((c) => (
            <label
              key={c.chave}
              className={`grid min-w-0 gap-1 text-xs font-bold text-[#43536b] ${c.largo ? 'sm:col-span-2' : ''}`}
            >
              {c.rotulo}
              {c.tipo === 'select' ? (
                <select
                  className={campo}
                  value={linha[c.chave]}
                  onChange={(e) =>
                    setLinhas((ls) =>
                      ls.map((l, i) => (i === indice ? { ...l, [c.chave]: e.target.value } : l)),
                    )
                  }
                >
                  {c.opcoes?.map((o) => (
                    <option key={o.valor} value={o.valor}>
                      {o.rotulo}
                    </option>
                  ))}
                </select>
              ) : c.tipo === 'area' ? (
                <textarea
                  className={`${campo} min-h-20`}
                  value={linha[c.chave]}
                  placeholder={c.placeholder}
                  onChange={(e) =>
                    setLinhas((ls) =>
                      ls.map((l, i) => (i === indice ? { ...l, [c.chave]: e.target.value } : l)),
                    )
                  }
                />
              ) : (
                <input
                  className={campo}
                  value={linha[c.chave]}
                  placeholder={c.placeholder}
                  onChange={(e) =>
                    setLinhas((ls) =>
                      ls.map((l, i) => (i === indice ? { ...l, [c.chave]: e.target.value } : l)),
                    )
                  }
                />
              )}
            </label>
          ))}
          <div className="sm:col-span-2">
            <button
              type="button"
              className="text-sm font-bold text-[#8a1c1c] underline"
              onClick={() => setLinhas((ls) => ls.filter((_, i) => i !== indice))}
            >
              Remover
            </button>
          </div>
        </div>
      ))}
      {linhas.length < max && (
        <div>
          <button
            type="button"
            className={botaoSecundario}
            onClick={() => setLinhas((ls) => [...ls, vazia()])}
          >
            + {rotuloAdicionar}
          </button>
        </div>
      )}
      {dica && <p className={ajuda}>{dica}</p>}
    </div>
  );
}

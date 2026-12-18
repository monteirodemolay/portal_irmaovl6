'use client';

import { useState, useTransition } from 'react';
import { importarDiretoriaAction, salvarSecaoSiteAction } from '../actions/site-admin-actions';
import { blocosParaTexto, textoParaBlocos } from '../lib/blocos-texto';
import type { BlocoTexto, SecaoChave } from '../lib/site-content';

/**
 * Formulário de uma seção do site público, montado a partir de uma lista
 * de campos. Grava a seção inteira no Wix pelo botão Salvar.
 */
export type Campo =
  | {
      tipo: 'texto' | 'textarea' | 'data' | 'hora' | 'url';
      chave: string;
      rotulo: string;
      ajuda?: string;
    }
  | { tipo: 'checkbox'; chave: string; rotulo: string; ajuda?: string }
  | {
      tipo: 'select';
      chave: string;
      rotulo: string;
      opcoes: { valor: number | string; rotulo: string }[];
    }
  | { tipo: 'blocos'; chave: string; rotulo: string; ajuda?: string }
  | { tipo: 'lista'; chave: string; rotulo: string; item: string; campos: Campo[]; ajuda?: string };

type Valor = Record<string, unknown>;

function ler(obj: Valor, caminho: string): unknown {
  return caminho.split('.').reduce<unknown>((acc, k) => (acc as Valor | undefined)?.[k], obj);
}

function gravar(obj: Valor, caminho: string, valor: unknown): Valor {
  const [k, ...resto] = caminho.split('.');
  if (!resto.length) return { ...obj, [k!]: valor };
  return { ...obj, [k!]: gravar((obj[k!] as Valor) ?? {}, resto.join('.'), valor) };
}

const input =
  'w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent';

function vazioDe(campos: Campo[]): Valor {
  const out: Valor = {};
  for (const c of campos)
    out[c.chave] = c.tipo === 'checkbox' ? false : c.tipo === 'lista' ? [] : '';
  return out;
}

function CampoView({
  campo,
  valor,
  onChange,
}: {
  campo: Campo;
  valor: unknown;
  onChange: (v: unknown) => void;
}) {
  const id = `campo-${campo.chave}-${Math.abs(campo.rotulo.length * 7919) % 10000}`;
  if (campo.tipo === 'checkbox') {
    return (
      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          checked={Boolean(valor)}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-1 h-4 w-4"
        />
        <span>
          <span className="font-medium">{campo.rotulo}</span>
          {campo.ajuda ? <span className="text-muted block text-xs">{campo.ajuda}</span> : null}
        </span>
      </label>
    );
  }
  if (campo.tipo === 'lista') {
    const itens = (Array.isArray(valor) ? valor : []) as Valor[];
    const mover = (i: number, d: number) => {
      const j = i + d;
      if (j < 0 || j >= itens.length) return;
      const copia = [...itens];
      [copia[i], copia[j]] = [copia[j]!, copia[i]!];
      onChange(copia);
    };
    return (
      <fieldset className="border-border space-y-3 rounded-lg border p-3">
        <legend className="px-1 text-sm font-semibold">
          {campo.rotulo} <span className="text-muted font-normal">({itens.length})</span>
        </legend>
        {campo.ajuda ? <p className="text-muted text-xs">{campo.ajuda}</p> : null}
        {itens.map((item, i) => (
          <div key={i} className="space-y-2 rounded-md bg-black/5 p-3">
            <div className="text-muted flex items-center justify-between gap-2 text-xs">
              <span>
                {campo.item} {i + 1}
              </span>
              <span className="flex gap-1">
                <button
                  type="button"
                  className="border-border rounded border px-2 py-1"
                  onClick={() => mover(i, -1)}
                  aria-label="Subir"
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="border-border rounded border px-2 py-1"
                  onClick={() => mover(i, 1)}
                  aria-label="Descer"
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="border-border rounded border px-2 py-1 text-red-700"
                  onClick={() => onChange(itens.filter((_, k) => k !== i))}
                >
                  Remover
                </button>
              </span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {campo.campos.map((sub) => (
                <CampoView
                  key={sub.chave}
                  campo={sub}
                  valor={item[sub.chave]}
                  onChange={(v) =>
                    onChange(itens.map((it, k) => (k === i ? { ...it, [sub.chave]: v } : it)))
                  }
                />
              ))}
            </div>
          </div>
        ))}
        <button
          type="button"
          className="border-border rounded-md border px-3 py-2 text-sm font-medium"
          onClick={() => onChange([...itens, vazioDe(campo.campos)])}
        >
          + Adicionar {campo.item.toLowerCase()}
        </button>
      </fieldset>
    );
  }
  if (campo.tipo === 'blocos') {
    return <BlocosView campo={campo} valor={(valor as BlocoTexto[]) ?? []} onChange={onChange} />;
  }
  return (
    <label htmlFor={id} className="block space-y-1 text-sm">
      <span className="font-medium">{campo.rotulo}</span>
      {campo.tipo === 'textarea' ? (
        <textarea
          id={id}
          className={input}
          rows={4}
          value={String(valor ?? '')}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : campo.tipo === 'select' ? (
        <select
          id={id}
          className={input}
          value={String(valor ?? '')}
          onChange={(e) => {
            const opt = campo.opcoes.find((o) => String(o.valor) === e.target.value);
            onChange(opt ? opt.valor : e.target.value);
          }}
        >
          {campo.opcoes.map((o) => (
            <option key={String(o.valor)} value={String(o.valor)}>
              {o.rotulo}
            </option>
          ))}
        </select>
      ) : (
        <input
          id={id}
          className={input}
          type={campo.tipo === 'data' ? 'date' : campo.tipo === 'hora' ? 'time' : 'text'}
          value={String(valor ?? '')}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {'ajuda' in campo && campo.ajuda ? (
        <span className="text-muted block text-xs">{campo.ajuda}</span>
      ) : null}
    </label>
  );
}

function BlocosView({
  campo,
  valor,
  onChange,
}: {
  campo: Campo;
  valor: BlocoTexto[];
  onChange: (v: unknown) => void;
}) {
  const [texto, setTexto] = useState(() => blocosParaTexto(valor));
  return (
    <label className="block space-y-1 text-sm">
      <span className="font-medium">{campo.rotulo}</span>
      <span className="text-muted block text-xs">
        Parágrafos separados por uma linha em branco. Comece a linha com <code>## </code> para
        título de seção, <code>&gt; </code> para citação em destaque e <code>- </code> para item de
        lista.
      </span>
      <textarea
        className={`${input} font-mono`}
        rows={22}
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value);
          onChange(textoParaBlocos(e.target.value));
        }}
      />
    </label>
  );
}

export function SecaoEditor({
  chave,
  titulo,
  descricao,
  campos,
  inicial,
  gravadoNoWix,
}: {
  chave: SecaoChave;
  titulo: string;
  descricao: string;
  campos: Campo[];
  inicial: Valor;
  gravadoNoWix: boolean;
}) {
  const [valor, setValor] = useState<Valor>(inicial);
  const [estado, setEstado] = useState<{ ok: boolean; message: string | null }>({
    ok: true,
    message: null,
  });
  const [alterado, setAlterado] = useState(false);
  const [pendente, startTransition] = useTransition();

  const mudar = (caminho: string, v: unknown) => {
    setValor((atual) => gravar(atual, caminho, v));
    setAlterado(true);
  };

  return (
    <section id={chave} className="border-border bg-surface space-y-4 rounded-xl border p-4 sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{titulo}</h2>
          <p className="text-muted text-sm">{descricao}</p>
        </div>
        <span className="text-muted rounded-full bg-black/5 px-3 py-1 text-xs">
          {gravadoNoWix ? 'Gravado no Wix' : 'Texto de partida (ainda não salvo)'}
        </span>
      </header>
      {chave === 'gestao' ? (
        <button
          type="button"
          className="border-border rounded-md border px-3 py-2 text-sm"
          disabled={pendente}
          onClick={() =>
            startTransition(async () => {
              const r = await importarDiretoriaAction();
              if (!r.ok) {
                setEstado({ ok: false, message: r.message });
                return;
              }
              setValor((v) => ({ ...v, nome: r.nome || v.nome, cargos: r.cargos }));
              setAlterado(true);
              setEstado({
                ok: true,
                message: `${r.cargos.length} cargos trazidos do cadastro. Confira e salve.`,
              });
            })
          }
        >
          Trazer a diretoria do cadastro do Portal
        </button>
      ) : null}
      <div className="space-y-4">
        {campos.map((campo) => (
          <CampoView
            key={campo.chave}
            campo={campo}
            valor={ler(valor, campo.chave)}
            onChange={(v) => mudar(campo.chave, v)}
          />
        ))}
      </div>
      <footer className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={pendente || !alterado}
          className="bg-accent rounded-md px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
          onClick={() =>
            startTransition(async () => {
              const r = await salvarSecaoSiteAction(chave, JSON.stringify(valor));
              setEstado(r);
              if (r.ok) setAlterado(false);
            })
          }
        >
          {pendente ? 'Salvando…' : 'Salvar e publicar'}
        </button>
        <a
          className="text-sm underline"
          href={chave === 'inicio' ? '/inicio' : `/inicio/${chave}`}
          target="_blank"
          rel="noopener"
        >
          Ver no site
        </a>
        {estado.message ? (
          <span
            role="status"
            className={estado.ok ? 'text-sm text-green-800' : 'text-sm text-red-700'}
          >
            {estado.message}
          </span>
        ) : alterado ? (
          <span className="text-muted text-sm">Alterações ainda não salvas.</span>
        ) : null}
      </footer>
    </section>
  );
}

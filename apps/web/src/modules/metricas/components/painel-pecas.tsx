import Link from '@/components/link';
import type { ReactNode } from 'react';
import { gestaoUi as ui } from '@/modules/admin/components/gestao-ui';
import {
  META_ADESAO,
  nomeDoMes,
  primeiroDiaComDetalhe,
  textoDaVariacao,
  variacao,
  type Periodo,
} from '@/modules/metricas/lib/painel';

/** Card de uma das quatro perguntas do Painel. */
export function CardIndicador({
  pergunta,
  valor,
  descricao,
  atual,
  anterior,
  unidade,
  meta,
  children,
}: {
  pergunta: string;
  valor: string;
  descricao: string;
  /** Número usado na comparação (pode diferir do valor mostrado, como em %). */
  atual?: number;
  anterior?: number | null;
  unidade?: string;
  /** Porcentagem atual, para a barra da meta. */
  meta?: number;
  children?: ReactNode;
}) {
  const v = atual === undefined ? null : variacao(atual, anterior ?? null);
  const cor =
    !v || v.tipo === 'sem-base'
      ? 'text-[#5b687d]'
      : (v.tipo === 'numero' ? v.diferenca : v.porcentagem) > 0
        ? 'text-[#1f7a3a]'
        : (v.tipo === 'numero' ? v.diferenca : v.porcentagem) < 0
          ? 'text-[#b3261e]'
          : 'text-[#5b687d]';
  return (
    <article className={`${ui.cartao} grid content-start gap-1.5`}>
      <p className="m-0 text-[13px] font-extrabold text-[#8a6d12]">{pergunta}</p>
      <p className="font-display m-0 text-[44px] font-bold leading-none text-[#0b1f3a]">{valor}</p>
      <p className="m-0 text-sm text-[#43536b]">{descricao}</p>
      {meta !== undefined ? (
        <div className="mt-1" aria-label={`${meta}% de ${META_ADESAO}% de meta`}>
          <div className="relative h-2.5 rounded-full bg-[#f1ead6]">
            <span
              className="absolute inset-y-0 left-0 rounded-full bg-[#2d5aa8]"
              style={{ width: `${Math.min(100, meta)}%` }}
            />
            <span
              className="absolute -bottom-1 -top-1 w-0.5 bg-[#0b1f3a]"
              style={{ left: `${META_ADESAO}%` }}
            />
          </div>
          <p className="m-0 mt-1 flex justify-between text-xs text-[#5b687d]">
            <span>0%</span>
            <span>meta {META_ADESAO}%</span>
            <span>100%</span>
          </p>
        </div>
      ) : null}
      {v ? (
        <p className={`m-0 text-sm font-extrabold ${cor}`}>{textoDaVariacao(v, unidade)}</p>
      ) : null}
      {children}
    </article>
  );
}

const BASE = '/admin/metricas';

function chip(ativo: boolean) {
  return ativo
    ? 'inline-flex min-h-11 items-center rounded-full bg-[#c9a24a] px-4 text-sm font-extrabold text-[#0b1f3a]'
    : 'inline-flex min-h-11 items-center rounded-full border border-[#e7dfca] bg-white px-4 text-sm font-bold text-[#0b1f3a] hover:border-[#c9a24a]';
}

/** 7, 30 ou 90 dias, um mês e um intervalo de datas (dentro dos 3 meses guardados). */
export function SeletorDePeriodo({
  periodo,
  meses,
  hoje,
}: {
  periodo: Periodo;
  meses: string[];
  hoje: string;
}) {
  const minimo = primeiroDiaComDetalhe(hoje);
  const mesAtual = hoje.slice(0, 7);
  const opcoes = [...new Set([mesAtual, ...meses])].sort().reverse();
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Período">
        {[7, 30, 90].map((d) => (
          <Link
            key={d}
            href={`${BASE}?dias=${d}`}
            className={chip(periodo.tipo === 'dias' && periodo.busca.dias === String(d))}
            aria-current={
              periodo.tipo === 'dias' && periodo.busca.dias === String(d) ? 'true' : undefined
            }
          >
            {d} dias
          </Link>
        ))}
        <form action={BASE} className="flex items-center gap-2">
          <label htmlFor="painel-mes" className="sr-only">
            Mês
          </label>
          <select
            id="painel-mes"
            name="mes"
            defaultValue={periodo.mes ?? ''}
            className="min-h-11 rounded-full border border-[#e7dfca] bg-white px-4 text-sm font-bold text-[#0b1f3a]"
          >
            <option value="" disabled>
              Escolher mês
            </option>
            {opcoes.map((m) => (
              <option key={m} value={m}>
                {nomeDoMes(m)}
              </option>
            ))}
          </select>
          <button type="submit" className={chip(periodo.tipo === 'mes')}>
            Ver mês
          </button>
        </form>
      </div>
      <details
        className="rounded-2xl border border-[#e7dfca] bg-white px-4 py-2"
        open={periodo.tipo === 'intervalo'}
      >
        <summary className="min-h-9 cursor-pointer py-1 text-sm font-extrabold text-[#0b1f3a]">
          Escolher datas
        </summary>
        <form action={BASE} className="flex flex-wrap items-end gap-3 pb-2 pt-2">
          <label className="grid gap-1 text-xs font-bold text-[#5b687d]">
            De
            <input
              type="date"
              name="de"
              min={minimo}
              max={hoje}
              defaultValue={periodo.busca.de}
              required
              className="min-h-11 rounded-xl border border-[#d8c98f] px-3 text-base text-[#0b1f3a]"
            />
          </label>
          <label className="grid gap-1 text-xs font-bold text-[#5b687d]">
            Até
            <input
              type="date"
              name="ate"
              min={minimo}
              max={hoje}
              defaultValue={periodo.busca.ate}
              required
              className="min-h-11 rounded-xl border border-[#d8c98f] px-3 text-base text-[#0b1f3a]"
            />
          </label>
          <button type="submit" className={ui.secundario}>
            Ver
          </button>
        </form>
      </details>
    </div>
  );
}

export function enderecoDoRelatorio(periodo: Periodo, formato: 'pdf' | 'xlsx'): string {
  const p = new URLSearchParams({ ...periodo.busca, formato });
  return `/api/admin/metricas/relatorio?${p.toString()}`;
}

export function Legenda({
  itens,
}: {
  itens: { cor: string; rotulo: string; tracejado?: boolean }[];
}) {
  return (
    <p className="m-0 mb-2 flex flex-wrap gap-4 text-[13px] text-[#43536b]">
      {itens.map((i) => (
        <span key={i.rotulo} className="inline-flex items-center gap-2">
          <span
            aria-hidden
            className="inline-block w-4"
            style={
              i.tracejado
                ? { borderTop: `2px dashed ${i.cor}` }
                : { height: 3, borderRadius: 2, background: i.cor }
            }
          />
          {i.rotulo}
        </span>
      ))}
    </p>
  );
}

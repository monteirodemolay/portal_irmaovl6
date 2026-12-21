'use client';

import { useEffect, useRef, useState } from 'react';

/** Cores do Painel (validadas para daltonismo e contraste, 20/12/2026). */
export const COR_PORTAL = '#2d5aa8';
export const COR_SITE = '#b8872a';
const COR_ANTERIOR = '#a9b1bf';
const COR_GRADE = '#ece4cf';
const COR_TEXTO = '#5b687d';

function dataCurta(dia: string): string {
  const [, m, d] = dia.split('-');
  return `${Number(d)}/${Number(m)}`;
}

interface Ponto {
  dia: string;
  valor: number;
}

/**
 * Linha por dia do período, com o período anterior tracejado por trás.
 * Passar o dedo ou o mouse mostra o dia, o valor e o do período anterior.
 */
export function LinhaComparada({
  atual,
  anterior,
  cor,
  rotulo,
  unidade,
}: {
  atual: Ponto[];
  anterior: Ponto[];
  cor: string;
  rotulo: string;
  unidade: string;
}) {
  const caixa = useRef<HTMLDivElement>(null);
  const [largura, setLargura] = useState(600);
  const [foco, setFoco] = useState<number | null>(null);

  useEffect(() => {
    const el = caixa.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setLargura(el.clientWidth || 600));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const n = atual.length;
  if (n === 0) return null;
  const A = 190;
  const esq = 30;
  const base = 22;
  const topo = 8;
  const max = Math.max(1, ...atual.map((p) => p.valor), ...anterior.map((p) => p.valor));
  const x = (i: number) => esq + (largura - esq - 8) * (n === 1 ? 0.5 : i / (n - 1));
  const y = (v: number) => topo + (A - topo - base) * (1 - v / max);
  const caminho = (lista: Ponto[]) =>
    lista
      .slice(0, n)
      .map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.valor).toFixed(1)}`)
      .join('');
  const marcas = [0, Math.round(max / 2), max];
  const passo = Math.max(1, Math.ceil(n / 6));
  const f = foco === null ? null : atual[foco];

  const mover = (clientX: number) => {
    const r = caixa.current?.getBoundingClientRect();
    if (!r) return;
    const i = Math.round(((clientX - r.left - esq) / (largura - esq - 8)) * (n - 1));
    setFoco(Math.max(0, Math.min(n - 1, i)));
  };

  return (
    <div ref={caixa} className="relative">
      <svg
        width="100%"
        height={A}
        role="img"
        aria-label={rotulo}
        onPointerMove={(e) => mover(e.clientX)}
        onPointerLeave={() => setFoco(null)}
        className="block touch-pan-y"
      >
        {marcas.map((m) => (
          <g key={m}>
            <line x1={esq} x2={largura} y1={y(m)} y2={y(m)} stroke={COR_GRADE} />
            <text x={esq - 6} y={y(m) + 4} textAnchor="end" fontSize="11" fill={COR_TEXTO}>
              {m}
            </text>
          </g>
        ))}
        {atual.map((p, i) =>
          i % passo === 0 || i === n - 1 ? (
            <text key={p.dia} x={x(i)} y={A - 4} textAnchor="middle" fontSize="11" fill={COR_TEXTO}>
              {dataCurta(p.dia)}
            </text>
          ) : null,
        )}
        {anterior.length > 0 ? (
          <path
            d={caminho(anterior)}
            fill="none"
            stroke={COR_ANTERIOR}
            strokeWidth={2}
            strokeDasharray="4 4"
          />
        ) : null}
        <path d={caminho(atual)} fill="none" stroke={cor} strokeWidth={2} strokeLinejoin="round" />
        {foco !== null && f ? (
          <g>
            <line
              x1={x(foco)}
              x2={x(foco)}
              y1={topo}
              y2={A - base}
              stroke={COR_TEXTO}
              opacity={0.4}
            />
            <circle cx={x(foco)} cy={y(f.valor)} r={5} fill={cor} stroke="#fff" strokeWidth={2} />
          </g>
        ) : null}
      </svg>
      {foco !== null && f ? (
        <p
          role="status"
          className="pointer-events-none absolute top-0 m-0 whitespace-nowrap rounded-xl bg-[#0b1f3a] px-3 py-1.5 text-xs font-bold text-white"
          style={{ left: Math.min(Math.max(0, x(foco) - 70), Math.max(0, largura - 160)) }}
        >
          {dataCurta(f.dia)}: {f.valor} {unidade}
          {anterior[foco] ? ` · antes ${anterior[foco]!.valor}` : ''}
        </p>
      ) : null}
    </div>
  );
}

const SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

/** Dia da semana por hora: quanto mais escuro, mais páginas abertas. */
export function MapaDeCalor({ matriz }: { matriz: number[][] }) {
  const [foco, setFoco] = useState<string | null>(null);
  const max = Math.max(1, ...matriz.flat());
  if (matriz.flat().every((v) => v === 0)) {
    return <p className="m-0 text-[15px] text-[#43536b]">Ainda sem dados neste período.</p>;
  }
  return (
    <div>
      <div className="overflow-x-auto">
        <div
          className="grid min-w-[560px] gap-[2px] text-[11px] text-[#5b687d]"
          style={{ gridTemplateColumns: '3em repeat(24, minmax(0, 1fr))' }}
          onPointerLeave={() => setFoco(null)}
        >
          <span />
          {Array.from({ length: 24 }, (_, h) => (
            <span key={h} className="text-center">
              {h % 3 === 0 ? `${h}h` : ''}
            </span>
          ))}
          {matriz.map((linha, s) => (
            <div key={s} className="contents">
              <span className="self-center">{SEMANA[s]}</span>
              {linha.map((v, h) => {
                const t = v / max;
                const texto = `${SEMANA[s]}, ${h}h: ${v} ${v === 1 ? 'página' : 'páginas'}`;
                return (
                  <span
                    key={h}
                    title={texto}
                    aria-label={texto}
                    onPointerEnter={() => setFoco(texto)}
                    className="block aspect-square rounded-[3px]"
                    style={{
                      background:
                        v === 0
                          ? '#f1ead6'
                          : `color-mix(in oklab, ${COR_PORTAL} ${Math.round(12 + t * 88)}%, #f1ead6)`,
                    }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <p className="m-0 mt-2 min-h-5 text-sm font-semibold text-[#0b1f3a]" role="status">
        {foco ?? 'Passe o dedo ou o mouse num quadrado para ver o número.'}
      </p>
    </div>
  );
}

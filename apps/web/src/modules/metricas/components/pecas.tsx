import Link from '@/components/link';
import { gestaoUi as ui } from '@/modules/admin/components/gestao-ui';

export const ABAS_METRICAS = [
  { href: '/admin/metricas', label: 'Visão geral' },
  { href: '/admin/metricas/acessos', label: 'Acessos do Portal' },
  { href: '/admin/metricas/site', label: 'Site vl6.com.br' },
  { href: '/admin/configuracoes/auditoria', label: 'Auditoria' },
  { href: '/admin/metricas/falhas', label: 'Falhas' },
] as const;

/** Abas do módulo; a Auditoria aparece para quem só tem a Auditoria. */
export function AbasMetricas({
  atual,
  soAuditoria = false,
}: {
  atual: string;
  soAuditoria?: boolean;
}) {
  const abas = soAuditoria ? ABAS_METRICAS.filter((a) => a.label === 'Auditoria') : ABAS_METRICAS;
  if (abas.length < 2) return null;
  return (
    <nav aria-label="Telas de Métricas e Auditoria" className="-mx-1 overflow-x-auto">
      <ul className="m-0 flex list-none gap-2 p-1">
        {abas.map((aba) => {
          const ativo = aba.href === atual;
          return (
            <li key={aba.href} className="shrink-0">
              <Link
                href={aba.href}
                aria-current={ativo ? 'page' : undefined}
                className={
                  ativo
                    ? 'inline-flex min-h-11 items-center rounded-full bg-[#0b1f3a] px-4 text-sm font-extrabold text-white'
                    : 'inline-flex min-h-11 items-center rounded-full border border-[#e7dfca] bg-white px-4 text-sm font-extrabold text-[#0b1f3a] hover:border-[#c9a24a]'
                }
              >
                {aba.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function Numero({
  rotulo,
  valor,
  detalhe,
}: {
  rotulo: string;
  valor: string | number;
  detalhe?: string;
}) {
  return (
    <div className="rounded-2xl border border-[#e7dfca] bg-white px-4 py-3">
      <p className="m-0 text-xs font-bold text-[#5b687d]">{rotulo}</p>
      <p className="font-display m-0 text-3xl font-semibold text-[#0b1f3a]">{valor}</p>
      {detalhe ? <p className="m-0 text-xs text-[#5b687d]">{detalhe}</p> : null}
    </div>
  );
}

/** Barras horizontais simples, sem biblioteca de gráfico. */
export function Barras({
  itens,
  vazio = 'Ainda sem dados neste período.',
  cor = '#c9a24a',
}: {
  itens: { rotulo: string; valor: number }[];
  vazio?: string;
  /** Cor das barras (dourado por padrão). */
  cor?: string;
}) {
  const max = Math.max(1, ...itens.map((i) => i.valor));
  if (itens.length === 0 || itens.every((i) => i.valor === 0)) {
    return <p className={`${ui.texto} m-0`}>{vazio}</p>;
  }
  return (
    <ul className="m-0 grid list-none gap-2 p-0">
      {itens.map((item) => (
        <li
          key={item.rotulo}
          className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1"
        >
          <span className="truncate text-sm font-semibold text-[#0b1f3a]" title={item.rotulo}>
            {item.rotulo}
          </span>
          <span className="text-sm font-bold tabular-nums text-[#0b1f3a]">{item.valor}</span>
          <span className="col-span-2 block h-2 rounded-full bg-[#f1ead6]">
            <span
              className="block h-2 rounded-full"
              style={{
                width: `${Math.max(2, Math.round((item.valor / max) * 100))}%`,
                background: cor,
              }}
            />
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Colunas por dia (últimos dias), para ver a tendência de relance. */
export function ColunasPorDia({ dias }: { dias: { dia: string; valor: number }[] }) {
  const max = Math.max(1, ...dias.map((d) => d.valor));
  return (
    <div>
      <div className="flex h-28 items-end gap-[3px]" role="img" aria-label="Movimento por dia">
        {dias.map((d) => (
          <span
            key={d.dia}
            title={`${d.dia.split('-').reverse().join('/')}: ${d.valor}`}
            className="block flex-1 rounded-t bg-[#13234f]"
            style={{
              height: `${Math.max(3, Math.round((d.valor / max) * 100))}%`,
              opacity: d.valor ? 1 : 0.25,
            }}
          />
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-[#5b687d]">
        <span>{dias[0]?.dia.split('-').reverse().slice(0, 2).join('/')}</span>
        <span>hoje</span>
      </div>
    </div>
  );
}

export function Periodo({ atual, base }: { atual: number; base: string }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Período">
      {[7, 30, 90].map((d) => (
        <Link
          key={d}
          href={`${base}?dias=${d}`}
          aria-current={d === atual ? 'true' : undefined}
          className={
            d === atual
              ? 'inline-flex min-h-10 items-center rounded-full bg-[#c9a24a] px-4 text-sm font-extrabold text-[#0b1f3a]'
              : 'inline-flex min-h-10 items-center rounded-full border border-[#e7dfca] bg-white px-4 text-sm font-bold text-[#0b1f3a]'
          }
        >
          {d} dias
        </Link>
      ))}
    </div>
  );
}

export function lerDias(valor: string | string[] | undefined): number {
  const n = Number(Array.isArray(valor) ? valor[0] : valor);
  return n === 7 || n === 90 ? n : 30;
}

export const FORMATO_DATA_HORA = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

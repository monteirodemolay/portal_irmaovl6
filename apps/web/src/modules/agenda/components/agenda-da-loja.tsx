'use client';

import { useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, cn } from '@vl6/ui';
import Link from '@/components/link';
import {
  agruparPorMes,
  quandoSera,
  type AgendaMontada,
  type GrupoAgenda,
  type ItemAgenda,
} from '../lib/agenda-da-loja';
import { AttendanceButtons } from './attendance-buttons';

type Aba = 'proximos' | 'realizados';
type Filtro = GrupoAgenda | 'tudo';

const FILTROS: { valor: Filtro; texto: string }[] = [
  { valor: 'tudo', texto: 'Tudo' },
  { valor: 'sessao', texto: 'Sessões' },
  { valor: 'reuniao', texto: 'Reuniões' },
  { valor: 'evento', texto: 'Eventos' },
];

const PONTO: Record<GrupoAgenda, string> = {
  sessao: 'bg-[#1f4e9c]',
  reuniao: 'bg-[#0f766e]',
  evento: 'bg-[#c2570c]',
};

const acao =
  'inline-flex min-h-11 items-center rounded-full border border-[#d8c98f] bg-white px-4 text-sm font-bold text-[#0b1f3a] hover:bg-[#f7f1df]';
const foco =
  'focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[#c9a227]';

const MESES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];
const SEMANA = [
  ['D', 'domingo'],
  ['S', 'segunda'],
  ['T', 'terça'],
  ['Q', 'quarta'],
  ['Q', 'quinta'],
  ['S', 'sexta'],
  ['S', 'sábado'],
] as const;

export interface AgendaDaLojaProps extends AgendaMontada {
  /** Hoje em Brasília, `AAAA-MM-DD`. */
  hoje: string;
  /** Primeiro e último mês carregados, `AAAA-MM`. */
  primeiroMes: string;
  ultimoMes: string;
}

export function AgendaDaLoja({
  proximos,
  realizados,
  recesso,
  hoje,
  primeiroMes,
  ultimoMes,
}: AgendaDaLojaProps) {
  const proximo = proximos[0] ?? null;
  const [aba, setAba] = useState<Aba>('proximos');
  const [filtro, setFiltro] = useState<Filtro>('tudo');
  const [aberto, setAberto] = useState<string | null>(null);
  const [dia, setDia] = useState<string | null>(null);
  const [calendarioAberto, setCalendarioAberto] = useState(false);
  const [mes, setMes] = useState((proximo?.chave ?? hoje).slice(0, 7));

  const todos = [...realizados, ...proximos];
  const base = dia
    ? todos.filter((item) => item.chave === dia)
    : aba === 'proximos'
      ? proximos
      : realizados;
  const lista = base.filter((item) => filtro === 'tudo' || item.grupo === filtro);

  function escolherDia(chave: string) {
    if (dia === chave) {
      setDia(null);
      setAberto(null);
      return;
    }
    const doDia = todos.filter((item) => item.chave === chave);
    setDia(chave);
    setFiltro('tudo');
    setAberto(doDia.length === 1 ? (doDia[0]?.id ?? null) : null);
  }

  return (
    <div className="flex min-w-0 flex-col gap-5 lg:flex-row lg:items-start">
      <div className="flex min-w-0 flex-col gap-3.5 lg:w-[340px] lg:shrink-0">
        {recesso ? (
          <p className="m-0 rounded-2xl border border-[#d8c98f] bg-[#f7f1df] px-4 py-3 text-[15px] font-bold text-[#0b1f3a]">
            {recesso.titulo} até {recesso.ate}
          </p>
        ) : null}

        {proximo ? (
          <section
            aria-label="Próximo compromisso"
            className="rounded-[20px] bg-[#0b1f3a] p-[18px] text-white"
          >
            <p className="m-0 text-[13px] font-bold text-[#f3d98b]">
              Próximo compromisso, {quandoSera(proximo.chave, hoje)}
            </p>
            <h2 className="font-display m-0 mt-1.5 text-[27px] font-bold leading-[1.1] text-white">
              {proximo.titulo}
            </h2>
            <p className="m-0 mt-1 text-[15px] text-[#dfe5ee]">
              {proximo.dataPorExtenso}
              {proximo.hora ? `, às ${proximo.hora}` : ''}
              {proximo.local ? <span className="block">{proximo.local}</span> : null}
            </p>
            <div className="mt-3.5 flex flex-wrap items-center gap-2">
              {proximo.pedePresenca ? (
                <AttendanceButtons eventId={proximo.id} currentStatus={proximo.resposta} onDark />
              ) : null}
              <button
                type="button"
                onClick={() => {
                  setAba('proximos');
                  setFiltro('tudo');
                  setDia(null);
                  setAberto(proximo.id);
                  // No celular a linha fica abaixo da dobra: leva o Irmão até ela.
                  requestAnimationFrame(() =>
                    document
                      .getElementById(`linha-${proximo.id}`)
                      ?.scrollIntoView({ block: 'center' }),
                  );
                }}
                className={cn(
                  'min-h-11 rounded-full border border-[#6f7f97] px-4 text-sm font-bold text-white hover:bg-white/10',
                  foco,
                )}
              >
                Ver detalhes
              </button>
            </div>
          </section>
        ) : null}

        <Calendario
          itens={todos}
          mes={mes}
          aberto={calendarioAberto}
          diaEscolhido={dia}
          hoje={hoje}
          primeiroMes={primeiroMes}
          ultimoMes={ultimoMes}
          onAlternar={() => setCalendarioAberto((valor) => !valor)}
          onMes={setMes}
          onDia={escolherDia}
        />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex gap-1 rounded-[14px] bg-[#e9e1cc] p-1">
          {(
            [
              ['proximos', 'Próximos'],
              ['realizados', 'Já realizados'],
            ] as const
          ).map(([valor, texto]) => (
            <button
              key={valor}
              type="button"
              aria-pressed={!dia && aba === valor}
              onClick={() => {
                setAba(valor);
                setDia(null);
                setAberto(null);
              }}
              className={cn(
                'min-h-11 flex-1 rounded-[11px] text-[15px] font-extrabold text-[#0b1f3a]',
                !dia && aba === valor && 'bg-white',
                foco,
              )}
            >
              {texto}
            </button>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {FILTROS.map(({ valor, texto }) => (
            <button
              key={valor}
              type="button"
              aria-pressed={filtro === valor}
              onClick={() => {
                setFiltro(valor);
                setAberto(null);
              }}
              className={cn(
                'min-h-11 rounded-full border px-3 text-sm font-bold',
                filtro === valor
                  ? 'border-[#0b1f3a] bg-[#0b1f3a] text-white'
                  : 'border-[#d8c98f] bg-white text-[#0b1f3a]',
                foco,
              )}
            >
              {texto}
            </button>
          ))}
        </div>

        {dia ? (
          <button
            type="button"
            onClick={() => {
              setDia(null);
              setAberto(null);
            }}
            className={cn(acao, foco, 'mt-2.5')}
          >
            Só {dia.slice(8)}/{dia.slice(5, 7)}, tocar para ver tudo
          </button>
        ) : null}

        {agruparPorMes(lista).map((grupo) => (
          <section key={grupo.mes}>
            <h2 className="font-display m-0 mb-2 mt-5 text-[23px] font-bold text-[#0b1f3a]">
              {grupo.mes}
            </h2>
            <ul className="m-0 list-none divide-y divide-[#eee7d6] overflow-hidden rounded-[18px] border border-[#e7dfca] bg-white p-0">
              {grupo.itens.map((item) => (
                <Linha
                  key={item.id}
                  item={item}
                  hoje={hoje}
                  aberto={aberto === item.id}
                  onAlternar={() => setAberto(aberto === item.id ? null : item.id)}
                />
              ))}
            </ul>
          </section>
        ))}

        {lista.length === 0 ? (
          <p className="m-0 mt-4 rounded-[18px] border border-[#e7dfca] bg-white p-[18px] text-[15px] text-[#43536b]">
            {todos.length === 0
              ? 'Nenhum compromisso cadastrado neste período. Assim que a Loja confirmar, ele aparece aqui.'
              : 'Nada marcado aqui. Escolha outro filtro ou outro dia.'}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function Linha({
  item,
  hoje,
  aberto,
  onAlternar,
}: {
  item: ItemAgenda;
  hoje: string;
  aberto: boolean;
  onAlternar: () => void;
}) {
  const detalheId = `agenda-${item.id}`;
  return (
    <li id={`linha-${item.id}`}>
      <button
        type="button"
        aria-expanded={aberto}
        aria-controls={detalheId}
        onClick={onAlternar}
        className={cn(
          'flex w-full items-center gap-3 px-3.5 py-[11px] text-left text-[#0b1f3a] hover:bg-[#fbf8f0]',
          aberto && 'bg-[#fbf8f0]',
          foco,
          'focus-visible:-outline-offset-2',
        )}
      >
        <span className="w-10 shrink-0 text-center">
          <span className="font-display block text-[25px] font-bold lining-nums leading-none">
            {item.dia}
          </span>
          <span className="block text-xs font-bold text-[#7a600d]">{item.semana}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block break-words text-base font-bold leading-tight">{item.titulo}</span>
          <span className="mt-0.5 block text-[13px] text-[#43536b]">
            <span
              aria-hidden="true"
              className={cn('mr-1.5 inline-block h-2 w-2 rounded-full', PONTO[item.grupo])}
            />
            {[item.rotulo, item.hora, item.local].filter(Boolean).join(' · ')}
          </span>
        </span>
        <ChevronDown
          size={20}
          aria-hidden="true"
          className={cn('shrink-0 text-[#7a600d]', aberto && 'rotate-180')}
        />
      </button>
      {aberto ? (
        <div id={detalheId} className="bg-[#fbf8f0] pb-3.5 pl-[66px] pr-3.5">
          {item.descricao ? (
            <p className="m-0 mb-2.5 whitespace-pre-line text-sm text-[#43536b]">
              {item.descricao}
            </p>
          ) : null}
          {item.pedePresenca && !item.realizado ? (
            <div className="mb-2.5">
              <AttendanceButtons eventId={item.id} currentStatus={item.resposta} />
            </div>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <Link href={`/eventos/${item.id}`} className={acao}>
              {item.realizado ? 'Ver fotos e registro' : 'Abrir página completa'}
            </Link>
            {item.realizado || item.chave <= hoje ? (
              <Link href={`/eventos/${item.id}/enviar-fotos`} className={acao}>
                Enviar fotos
              </Link>
            ) : (
              <a href={`/api/agenda/${item.id}/ics`} className={acao}>
                Pôr no meu calendário
              </a>
            )}
          </div>
        </div>
      ) : null}
    </li>
  );
}

function somarMes(mes: string, quantos: number): string {
  const [ano = 0, numero = 1] = mes.split('-').map(Number);
  const total = ano * 12 + (numero - 1) + quantos;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`;
}

function Calendario({
  itens,
  mes,
  aberto,
  diaEscolhido,
  hoje,
  primeiroMes,
  ultimoMes,
  onAlternar,
  onMes,
  onDia,
}: {
  itens: ItemAgenda[];
  mes: string;
  aberto: boolean;
  diaEscolhido: string | null;
  hoje: string;
  primeiroMes: string;
  ultimoMes: string;
  onAlternar: () => void;
  onMes: (mes: string) => void;
  onDia: (chave: string) => void;
}) {
  const [ano = 0, numero = 1] = mes.split('-').map(Number);
  const nomeDoMes = `${MESES[numero - 1]} de ${ano}`;
  const vazios = new Date(Date.UTC(ano, numero - 1, 1)).getUTCDay();
  const totalDeDias = new Date(Date.UTC(ano, numero, 0)).getUTCDate();
  const seta = cn(
    'flex h-11 w-11 items-center justify-center rounded-xl text-[#0b1f3a] disabled:opacity-30',
    foco,
  );

  return (
    <section
      aria-label="Calendário"
      className="rounded-[20px] border border-[#e7dfca] bg-white px-3.5 py-1.5"
    >
      {/* No computador o calendário fica sempre à vista; no celular, abre ao tocar. */}
      <button
        type="button"
        aria-expanded={aberto}
        onClick={onAlternar}
        className={cn(
          'flex min-h-11 w-full items-center justify-between text-left text-[15px] font-extrabold text-[#0b1f3a] lg:hidden',
          foco,
        )}
      >
        {aberto ? 'Fechar calendário' : 'Ver calendário do mês'}
        <ChevronDown
          size={20}
          aria-hidden="true"
          className={cn('text-[#7a600d]', aberto && 'rotate-180')}
        />
      </button>
      <div className={cn('pb-2 lg:block', !aberto && 'hidden')}>
        <div className="flex items-center justify-between">
          <button
            type="button"
            aria-label="Mês anterior"
            disabled={mes <= primeiroMes}
            onClick={() => onMes(somarMes(mes, -1))}
            className={seta}
          >
            <ChevronLeft size={20} />
          </button>
          <p aria-live="polite" className="m-0 text-[15px] font-extrabold text-[#0b1f3a]">
            {nomeDoMes}
          </p>
          <button
            type="button"
            aria-label="Próximo mês"
            disabled={mes >= ultimoMes}
            onClick={() => onMes(somarMes(mes, 1))}
            className={seta}
          >
            <ChevronRight size={20} />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-0.5 text-center">
          {SEMANA.map(([letra, nome]) => (
            <abbr
              key={nome}
              title={nome}
              className="py-1 text-xs font-bold text-[#5d6675] no-underline"
            >
              {letra}
            </abbr>
          ))}
          {Array.from({ length: vazios }, (_, i) => (
            <span key={`vazio-${i}`} />
          ))}
          {Array.from({ length: totalDeDias }, (_, i) => {
            const chave = `${mes}-${String(i + 1).padStart(2, '0')}`;
            const doDia = itens.filter((item) => item.chave === chave);
            const primeiro = doDia[0];
            const ehHoje = chave === hoje;
            if (!primeiro) {
              return (
                <span
                  key={chave}
                  className={cn(
                    'flex h-11 items-center justify-center rounded-xl text-sm text-[#5d6675]',
                    ehHoje && 'font-extrabold text-[#0b1f3a] ring-1 ring-inset ring-[#c9a227]',
                  )}
                >
                  {i + 1}
                </span>
              );
            }
            const escolhido = diaEscolhido === chave;
            return (
              <button
                key={chave}
                type="button"
                aria-pressed={escolhido}
                aria-label={`${i + 1} de ${MESES[numero - 1]}, ${doDia.map((item) => item.titulo).join(', ')}`}
                onClick={() => onDia(chave)}
                className={cn(
                  'flex h-11 flex-col items-center justify-center gap-[3px] rounded-xl text-sm font-extrabold',
                  escolhido ? 'bg-[#0b1f3a] text-white' : 'bg-[#f7f1df] text-[#0b1f3a]',
                  ehHoje && 'ring-1 ring-inset ring-[#c9a227]',
                  foco,
                )}
              >
                {i + 1}
                <span
                  aria-hidden="true"
                  className={cn(
                    'h-1.5 w-1.5 rounded-full',
                    escolhido ? 'bg-[#f3d98b]' : PONTO[primeiro.grupo],
                  )}
                />
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

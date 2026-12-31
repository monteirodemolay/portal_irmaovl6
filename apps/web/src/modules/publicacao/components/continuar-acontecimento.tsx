'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from '@/components/link';
import { gestaoUi as ui, normalizarBusca } from '@/components/gestao-ui';
import { listarAcontecimentosAction } from '../actions/publicacao-actions';
import type { LinhaDoAcontecimento } from '../lib/linha';
import { Situacao } from './situacao';

const FUSO = 'America/Sao_Paulo';
const DIA = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, day: '2-digit' });
const MES = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, month: 'short' });
const COMPLETA = new Intl.DateTimeFormat('pt-BR', {
  timeZone: FUSO,
  day: '2-digit',
  month: 'long',
  year: 'numeric',
});
const NUMERICA = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, dateStyle: 'short' });
const POR_VEZ = 20;

type Ordem = 'recentes' | 'antigos' | 'titulo';

/** Lista curta de cara; ao procurar, busca em todos os acontecimentos já registrados. */
export function ContinuarAcontecimento({ iniciais }: { iniciais: LinhaDoAcontecimento[] }) {
  const [busca, setBusca] = useState('');
  const [gestao, setGestao] = useState('');
  const [ordem, setOrdem] = useState<Ordem>('recentes');
  const [limite, setLimite] = useState(POR_VEZ);
  const [todos, setTodos] = useState<Awaited<ReturnType<typeof listarAcontecimentosAction>> | null>(
    null,
  );
  const [erro, setErro] = useState(false);
  const [carregando, iniciar] = useTransition();

  function carregarTodos() {
    if (todos || carregando) return;
    setErro(false);
    iniciar(async () => {
      try {
        setTodos(await listarAcontecimentosAction());
      } catch {
        setErro(true);
      }
    });
  }

  const termo = normalizarBusca(busca.trim());
  const procurando = Boolean(termo || gestao) || ordem !== 'recentes';
  const achados = useMemo(() => {
    if (!procurando) return iniciais;
    return (todos?.linhas ?? iniciais)
      .filter((linha) => !gestao || linha.boardTermId === gestao)
      .filter((linha) => {
        if (!termo) return true;
        const data = new Date(linha.data);
        return normalizarBusca(
          `${linha.titulo} ${linha.local} ${linha.tipo} ${NUMERICA.format(data)} ${COMPLETA.format(data)}`,
        ).includes(termo);
      })
      .sort((a, b) =>
        ordem === 'titulo'
          ? a.titulo.localeCompare(b.titulo, 'pt-BR')
          : ordem === 'antigos'
            ? a.data.localeCompare(b.data)
            : b.data.localeCompare(a.data),
      );
  }, [procurando, iniciais, todos, gestao, termo, ordem]);

  return (
    <div className={ui.cartao}>
      <h2 className={ui.subtitulo}>Continuar um acontecimento</h2>
      <input
        type="search"
        value={busca}
        onFocus={carregarTodos}
        onChange={(e) => {
          setBusca(e.target.value);
          setLimite(POR_VEZ);
          carregarTodos();
        }}
        aria-label="Buscar acontecimento"
        placeholder="Buscar por título, local ou data"
        className={`${ui.campo} mt-4`}
      />
      <details className="mt-2" onToggle={carregarTodos}>
        <summary className="flex min-h-9 cursor-pointer items-center text-sm font-bold text-[#7d6210]">
          Filtrar e ordenar
        </summary>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-semibold">
            Gestão
            <select
              value={gestao}
              onChange={(e) => setGestao(e.target.value)}
              className={`${ui.campo} mt-1`}
            >
              <option value="">Todas</option>
              {todos?.gestoes.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.nome}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-semibold">
            Ordem
            <select
              value={ordem}
              onChange={(e) => setOrdem(e.target.value as Ordem)}
              className={`${ui.campo} mt-1`}
            >
              <option value="recentes">Mais recentes primeiro</option>
              <option value="antigos">Mais antigos primeiro</option>
              <option value="titulo">Pelo título</option>
            </select>
          </label>
        </div>
      </details>
      <p role="status" className="m-0 text-sm text-[#43536b]">
        {procurando && carregando ? 'Buscando em todos os acontecimentos…' : null}
        {erro ? 'Não foi possível buscar em todos. Toque na busca para tentar de novo.' : null}
      </p>
      <ul className="m-0 mt-3 list-none p-0">
        {achados.slice(0, procurando ? limite : undefined).map((linha) => {
          const data = new Date(linha.data);
          return (
            <li key={linha.id} className="border-t border-[#efe8d6]">
              <Link
                href={`/admin/publicacoes/${linha.id}`}
                className="flex items-center gap-3 py-3 hover:bg-[#fbf7ec]"
              >
                <span className="w-12 shrink-0 text-center leading-tight">
                  <span className="font-display block text-2xl font-bold">{DIA.format(data)}</span>
                  <span className="block text-xs text-[#43536b]">
                    {MES.format(data).replace('.', '')}
                    {data.getFullYear() !== new Date().getFullYear() || procurando
                      ? ` ${data.getFullYear()}`
                      : ''}
                  </span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className={ui.linkTitulo}>{linha.titulo}</span>
                  <span className="block text-sm text-[#43536b]">{linha.detalhe}</span>
                </span>
                <Situacao rascunho={linha.situacao === 'Rascunho'} />
              </Link>
            </li>
          );
        })}
      </ul>
      {achados.length === 0 && !carregando ? (
        <p className={ui.texto}>Nenhum acontecimento encontrado.</p>
      ) : null}
      {procurando && achados.length > limite ? (
        <button
          type="button"
          onClick={() => setLimite((n) => n + POR_VEZ)}
          className={`${ui.secundario} mt-3 w-full`}
        >
          Mostrar mais
        </button>
      ) : null}
    </div>
  );
}

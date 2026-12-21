'use client';

import Link from '@/components/link';
import { useEffect, useRef, useState, useTransition } from 'react';
import {
  acknowledgeNotificationAction,
  markAllNotificationsAsReadAction,
} from '../actions/notification-actions';
import type { CentralSeparada, ItemCentral } from '../lib/central-notificacoes';

/**
 * Central de Notificações (aprovada por Luís em 21/12/2026,
 * docs/architecture/32). Abriu, ficou lido: ao montar, marca tudo como
 * lido e o sino zera. A lista fica como chegou nesta visita (estado
 * local), para "Novas" não pular para "Já vistas" quando o servidor
 * revalida. O que exige ciência fica no topo até "Estou ciente".
 */

const ROTULO = 'm-0 mt-6 text-sm font-extrabold uppercase tracking-wide text-[#8a6d12] first:mt-0';
// O layout do Portal aumenta todo h2 no celular; o rótulo do grupo fica pequeno.
const ROTULO_ESTILO = { fontSize: 14, lineHeight: 1.3 } as const;
const BOTAO =
  'mt-3 inline-flex min-h-10 items-center rounded-full border border-[#d8c98f] px-4 text-sm font-extrabold text-[#0b1f3a] hover:bg-[#f7f1df] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a]';

const ICONES: Record<ItemCentral['tipo'], string> = {
  event: 'M3 5h18v16H3zM3 10h18M8 3v4M16 3v4',
  announcement: 'M3 11v2l13 5V6zM16 9h3a2 2 0 0 1 0 6h-3',
  acervo: 'M4 4h7a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6a3 3 0 0 0-3 3',
  news: 'M4 5h16v14H4zM8 9h8M8 13h8M8 17h5',
  file: 'M6 3h9l3 3v15H6zM14 3v4h4',
  system: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z',
};

function Icone({ tipo }: { tipo: ItemCentral['tipo'] }) {
  return (
    <span
      aria-hidden="true"
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#efe5c6] text-[#8a6d12]"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={ICONES[tipo]} />
      </svg>
    </span>
  );
}

function Item({ item, estilo }: { item: ItemCentral; estilo: 'nova' | 'vista' }) {
  return (
    <li
      className={
        estilo === 'nova'
          ? 'flex min-w-0 gap-3 rounded-2xl border border-[#d8c98f] bg-[#f7f1df] p-4'
          : 'flex min-w-0 gap-3 rounded-2xl border border-[#e7dfca] bg-white p-4 opacity-70'
      }
    >
      <Icone tipo={item.tipo} />
      <div className="min-w-0 flex-1">
        <strong className="block text-[15px] leading-snug text-[#0b1f3a]">
          {item.urgente ? <span className="text-[#a33b32]">Urgente · </span> : null}
          {item.titulo}
        </strong>
        {item.mensagem ? (
          <p className="m-0 mt-1 whitespace-pre-line text-[15px] leading-relaxed text-[#43536b]">
            {item.mensagem}
          </p>
        ) : null}
        <p className="m-0 mt-1 text-[13px] font-bold text-[#687386]">{item.quando}</p>
        {item.acao ? (
          <Link href={item.acao.href} className={BOTAO}>
            {item.acao.rotulo}
          </Link>
        ) : null}
      </div>
    </li>
  );
}

export function CentralNotificacoes({
  inicial,
  haNaoLidas,
}: {
  inicial: CentralSeparada;
  haNaoLidas: boolean;
}) {
  const [central, setCentral] = useState(inicial);
  const [, startTransition] = useTransition();
  const marcou = useRef(false);

  useEffect(() => {
    if (!haNaoLidas || marcou.current) return;
    marcou.current = true;
    startTransition(() => markAllNotificationsAsReadAction());
  }, [haNaoLidas]);

  function confirmar(item: ItemCentral) {
    setCentral((atual) => ({
      ...atual,
      paraConfirmar: atual.paraConfirmar.filter((i) => i.id !== item.id),
      vistas: [{ ...item, mensagem: 'Ciência confirmada.', quando: 'agora' }, ...atual.vistas],
    }));
    startTransition(() => acknowledgeNotificationAction(item.id));
  }

  const vazio =
    central.paraConfirmar.length === 0 &&
    central.novas.length === 0 &&
    central.emVigor.length === 0 &&
    central.vistas.length === 0;

  if (vazio) {
    return (
      <div className="rounded-2xl bg-[#f7f1df] px-4 py-10 text-center">
        <p className="font-display m-0 text-xl font-bold text-[#0b1f3a]">Nada novo por aqui</p>
        <p className="m-0 mt-2 text-[15px] leading-relaxed text-[#43536b]">
          Quando a Loja tiver algo para você, aparece aqui e o sino mostra o número.
        </p>
      </div>
    );
  }

  return (
    <div className="min-w-0">
      {central.paraConfirmar.length > 0 ? (
        <>
          <h2 className={ROTULO} style={ROTULO_ESTILO}>
            Para confirmar
          </h2>
          <ul className="m-0 mt-3 grid list-none gap-3 p-0">
            {central.paraConfirmar.map((item) => (
              <li
                key={item.id}
                className="flex min-w-0 gap-3 rounded-2xl border-2 border-[#c9a43a] bg-[#fff8e2] p-4"
              >
                <Icone tipo={item.tipo} />
                <div className="min-w-0 flex-1">
                  <strong className="block text-[15px] leading-snug text-[#0b1f3a]">
                    {item.titulo}
                  </strong>
                  {item.mensagem ? (
                    <p className="m-0 mt-1 whitespace-pre-line text-[15px] leading-relaxed text-[#43536b]">
                      {item.mensagem}
                    </p>
                  ) : null}
                  <p className="m-0 mt-1 text-[13px] font-bold text-[#687386]">{item.quando}</p>
                  <p className="m-0 mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => confirmar(item)}
                      className="inline-flex min-h-11 items-center rounded-full bg-[#0b1f3a] px-5 text-sm font-extrabold text-[#f3d98b] hover:bg-[#12294d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b58a2a]"
                    >
                      Estou ciente
                    </button>
                    {item.acao ? (
                      <Link href={item.acao.href} className={`${BOTAO} mt-0`}>
                        {item.acao.rotulo}
                      </Link>
                    ) : null}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {central.novas.length > 0 ? (
        <>
          <h2 className={ROTULO} style={ROTULO_ESTILO}>
            Novas · {central.novas.length}
          </h2>
          <ul className="m-0 mt-3 grid list-none gap-3 p-0">
            {central.novas.map((item) => (
              <Item key={item.id} item={item} estilo="nova" />
            ))}
          </ul>
        </>
      ) : null}

      {central.emVigor.length > 0 ? (
        <>
          <h2 className={ROTULO} style={ROTULO_ESTILO}>
            Avisos da Loja em vigor
          </h2>
          <ul className="m-0 mt-3 grid list-none gap-3 p-0">
            {central.emVigor.map((aviso) => (
              <li
                key={aviso.id}
                className="flex min-w-0 gap-3 rounded-2xl border border-[#e7dfca] bg-white p-4"
              >
                <Icone tipo="announcement" />
                <div className="min-w-0 flex-1">
                  <strong className="block text-[15px] leading-snug text-[#0b1f3a]">
                    {aviso.titulo}
                  </strong>
                  {aviso.descricao ? (
                    <p className="m-0 mt-1 whitespace-pre-line text-[15px] leading-relaxed text-[#43536b]">
                      {aviso.descricao}
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {central.vistas.length > 0 ? (
        <>
          <h2 className={ROTULO} style={ROTULO_ESTILO}>
            Já vistas
          </h2>
          <ul className="m-0 mt-3 grid list-none gap-3 p-0">
            {central.vistas.map((item) => (
              <Item key={item.id} item={item} estilo="vista" />
            ))}
          </ul>
          <p className="m-0 mt-3 text-[13px] text-[#687386]">
            As já vistas somem sozinhas depois de 15 dias.
          </p>
        </>
      ) : null}
    </div>
  );
}

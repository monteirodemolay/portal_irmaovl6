'use client';

import { useEffect, useState } from 'react';
import {
  ACTIVITY_ROLES,
  ACTIVITY_ROLE_LABELS,
  BUSINESS_PAGE_KINDS,
  BUSINESS_PAGE_KIND_LABELS,
  type ActivityRole,
  type BusinessPageKind,
} from '@vl6/domain';
import Link from '@/components/link';
import { Button, Plus, Select } from '@vl6/ui';

interface PaginaAchada {
  id: string;
  nome: string;
  tipo: string;
  cidade: string | null;
  irmaos: number;
}

/**
 * Ligação da empresa digitada no perfil com a página dela no VL6 Business
 * (pedido de Luís, 30/12/2026). Primeiro mostra as páginas parecidas, para não
 * criar repetida; o botão "+" cria a página quando o Irmão salvar a seção.
 */
export function EmpresaNoBusiness({
  id,
  empresa,
  pageId,
  novaPagina,
  atual,
  vinculo,
  jaVinculado,
  pelaGestao = false,
  onLigar,
  onCriar,
  onVincular,
}: {
  id: string;
  empresa: string;
  pageId: string | null;
  novaPagina: BusinessPageKind | null;
  /** Só quem trabalha lá hoje entra na lista de Irmãos da página. */
  atual: boolean;
  /** Como o Irmão aparece na página da empresa; `null` = não incluir. */
  vinculo: ActivityRole | null;
  jaVinculado: boolean;
  pelaGestao?: boolean;
  onLigar: (pagina: { id: string; nome: string } | null) => void;
  onCriar: (tipo: BusinessPageKind | null) => void;
  onVincular: (como: ActivityRole | null) => void;
}) {
  const [achadas, setAchadas] = useState<{ q: string; itens: PaginaAchada[] }>({
    q: '',
    itens: [],
  });
  const q = empresa.trim();

  useEffect(() => {
    if (pageId || novaPagina || q.length < 2) return;
    const controle = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/business/paginas?q=${encodeURIComponent(q)}`, {
          signal: controle.signal,
        });
        const itens = r.ok ? ((await r.json()) as { itens: PaginaAchada[] }).itens : [];
        setAchadas({ q, itens });
      } catch {
        // Sem a busca ainda dá para criar: ao salvar, o servidor confere o nome.
        if (!controle.signal.aborted) setAchadas({ q, itens: [] });
      }
    }, 250);
    return () => {
      clearTimeout(t);
      controle.abort();
    };
  }, [q, pageId, novaPagina]);

  const acao = 'text-[13px] font-bold text-[#8a1c1c] underline';
  const incluir = !atual ? null : jaVinculado ? (
    <p className="m-0 text-[13px]">
      {pelaGestao ? 'O Irmão já aparece' : 'Você já aparece'} na página desta empresa.
    </p>
  ) : (
    <div className="flex min-w-0 flex-col gap-2">
      <label className="flex min-w-0 items-start gap-3 text-sm font-bold text-[#0b1f3a]">
        <input
          type="checkbox"
          className="mt-0.5 h-5 w-5 shrink-0"
          checked={vinculo !== null}
          onChange={(e) => onVincular(e.target.checked ? 'empregado' : null)}
        />
        {pelaGestao
          ? 'Incluir como Irmão ligado a esta empresa'
          : 'Incluir-me como Irmão ligado a esta empresa'}
      </label>
      {vinculo ? (
        <>
          <label className="flex min-w-0 flex-col gap-1 text-[13px]" htmlFor={`${id}-como`}>
            Ligado como
            <Select
              id={`${id}-como`}
              value={vinculo}
              onChange={(e) => onVincular(e.target.value as ActivityRole)}
            >
              {ACTIVITY_ROLES.map((r) => (
                <option key={r} value={r}>
                  {ACTIVITY_ROLE_LABELS[r]}
                </option>
              ))}
            </Select>
          </label>
          <p className="m-0 text-[13px] text-[#5b6472]">
            O nome e o cargo aparecem na página da empresa, para os Irmãos logados.{' '}
            {pelaGestao ? (
              'O Irmão recebe aviso e pode editar ou remover.'
            ) : (
              <>
                Ao salvar, aceito as{' '}
                <Link href="/business/regras" target="_blank" className="font-bold underline">
                  regras de uso do VL6 Business
                </Link>
                .
              </>
            )}
          </p>
        </>
      ) : null}
    </div>
  );
  if (pageId) {
    return (
      <div className="flex min-w-0 flex-col gap-3 rounded-xl bg-[#fbf7ec] p-3">
        <p className="m-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] font-bold text-[#1d6b3a]">
          Ligada à página da empresa no VL6 Business
          <button type="button" className={acao} onClick={() => onLigar(null)}>
            desfazer
          </button>
        </p>
        {incluir}
      </div>
    );
  }
  if (q.length < 2) {
    return (
      <p className="text-muted m-0 text-[13px]">
        Escreva o nome para procurar a empresa no VL6 Business ou criar a página dela.
      </p>
    );
  }
  if (novaPagina) {
    return (
      <div className="flex min-w-0 flex-col gap-2 rounded-xl bg-[#fbf7ec] p-3">
        <p className="m-0 break-words text-[13px] font-bold text-[#0b1f3a]">
          Ao salvar, a página “{q}” será criada no VL6 Business e ligada ao perfil.
        </p>
        <label className="flex min-w-0 flex-col gap-1 text-[13px]" htmlFor={`${id}-tipo`}>
          Que tipo de página é?
          <Select
            id={`${id}-tipo`}
            value={novaPagina}
            onChange={(e) => onCriar(e.target.value as BusinessPageKind)}
          >
            {BUSINESS_PAGE_KINDS.map((k) => (
              <option key={k} value={k}>
                {BUSINESS_PAGE_KIND_LABELS[k]}
              </option>
            ))}
          </Select>
        </label>
        {incluir}
        <button type="button" className={`${acao} w-fit`} onClick={() => onCriar(null)}>
          não criar
        </button>
      </div>
    );
  }
  // O "+" só aparece depois da busca, para ninguém criar o que já existe.
  if (achadas.q !== q) {
    return <p className="text-muted m-0 text-[13px]">Procurando no VL6 Business…</p>;
  }
  const { itens } = achadas;
  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-xl bg-[#fbf7ec] p-3">
      {itens.length > 0 ? (
        <p className="m-0 text-[13px] font-bold text-[#0b1f3a]">
          Já existe no VL6 Business? Toque para ligar.
        </p>
      ) : null}
      {itens.map((p) => (
        <button
          key={p.id}
          type="button"
          className="min-h-11 break-words rounded-xl border border-[#e4dcc6] bg-white px-3 py-2 text-left text-sm font-bold text-[#0b1f3a]"
          onClick={() => onLigar(p)}
        >
          {p.nome}
          <span className="block text-[12px] font-normal text-[#5b6472]">
            {[
              p.tipo,
              p.cidade,
              p.irmaos === 1 ? '1 Irmão ligado' : p.irmaos ? `${p.irmaos} Irmãos ligados` : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </button>
      ))}
      <Button
        type="button"
        variant="outline"
        className="h-auto min-h-10 w-full justify-start gap-2 whitespace-normal py-2 text-left sm:w-fit"
        onClick={() => onCriar('empresa')}
      >
        <Plus size={16} aria-hidden className="shrink-0" />
        <span className="min-w-0 break-words">Criar “{q}” no VL6 Business</span>
      </Button>
    </div>
  );
}

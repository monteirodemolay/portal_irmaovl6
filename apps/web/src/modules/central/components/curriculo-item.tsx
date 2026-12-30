'use client';

import { useState, type ReactNode } from 'react';
import { Button, PenLine, Select, X } from '@vl6/ui';
import { FormField } from '@/components/forms/form-field';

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

/**
 * Mês e ano em duas listas, como no LinkedIn: quem não lembra do mês escolhe
 * só o ano. O valor é "AAAA-MM", "AAAA" ou vazio (`periodo-do-curriculo.ts`).
 */
export function MesAno({
  id,
  rotulo,
  valor,
  onChange,
  anosAFrente = 0,
}: {
  id: string;
  rotulo: string;
  valor: string;
  onChange: (valor: string) => void;
  anosAFrente?: number;
}) {
  const [mes, setMes] = useState(valor.slice(5, 7));
  const [ano, setAno] = useState(valor.slice(0, 4));
  const ultimo = new Date().getFullYear() + anosAFrente;
  const anos = Array.from({ length: ultimo - 1929 }, (_, i) => String(ultimo - i));
  if (ano && !anos.includes(ano)) anos.push(ano);
  const mudar = (novoMes: string, novoAno: string) => {
    setMes(novoMes);
    setAno(novoAno);
    onChange(novoAno ? (novoMes ? `${novoAno}-${novoMes}` : novoAno) : '');
  };
  return (
    <FormField label={rotulo} htmlFor={`${id}-ano`}>
      {/* Flex de propósito: no celular, a casca da Gestão empilha os grids. */}
      <div className="flex min-w-0 gap-2 [&>*]:min-w-0 [&>*]:flex-1">
        <Select
          id={`${id}-mes`}
          aria-label={`${rotulo}: mês`}
          value={mes}
          onChange={(e) => mudar(e.target.value, ano)}
        >
          <option value="">Mês</option>
          {MESES.map((nome, i) => (
            <option key={nome} value={String(i + 1).padStart(2, '0')}>
              {nome}
            </option>
          ))}
        </Select>
        <Select
          id={`${id}-ano`}
          aria-label={`${rotulo}: ano`}
          value={ano}
          onChange={(e) => mudar(mes, e.target.value)}
        >
          <option value="">Ano</option>
          {anos.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </Select>
      </div>
    </FormField>
  );
}

/**
 * Item do currículo no modelo do LinkedIn: fechado, mostra o resumo com a
 * canetinha; aberto, mostra os campos. Nada é gravado até salvar a seção.
 */
export function ItemDoCurriculo({
  titulo,
  subtitulo,
  detalhe,
  aberto,
  podeConcluir,
  onAbrir,
  onConcluir,
  onRemover,
  children,
}: {
  titulo: string;
  subtitulo?: string | null;
  detalhe?: string | null;
  aberto: boolean;
  podeConcluir: boolean;
  onAbrir: () => void;
  onConcluir: () => void;
  onRemover: () => void;
  children: ReactNode;
}) {
  const botao =
    'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#8a6a1f] hover:bg-[#f7f1df]';
  return (
    <div className="border-border bg-surface flex min-w-0 flex-col gap-3 rounded-xl border p-4">
      <div className="flex min-w-0 items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="m-0 break-words text-[15px] font-bold leading-snug">
            {titulo || 'Nova, ainda sem nome'}
          </p>
          {!aberto && subtitulo ? (
            <p className="m-0 mt-0.5 break-words text-sm">{subtitulo}</p>
          ) : null}
          {!aberto && detalhe ? (
            <p className="text-muted m-0 mt-0.5 text-[13px]">{detalhe}</p>
          ) : null}
        </div>
        {!aberto ? (
          <button type="button" aria-label={`Editar ${titulo}`} onClick={onAbrir} className={botao}>
            <PenLine size={16} aria-hidden />
          </button>
        ) : null}
        <button
          type="button"
          aria-label={`Remover ${titulo || 'item novo'}`}
          onClick={onRemover}
          className={botao}
        >
          <X size={16} aria-hidden />
        </button>
      </div>
      {aberto ? (
        <>
          {children}
          <Button
            type="button"
            variant="outline"
            className="w-fit"
            disabled={!podeConcluir}
            onClick={onConcluir}
          >
            Concluir
          </Button>
        </>
      ) : null}
    </div>
  );
}

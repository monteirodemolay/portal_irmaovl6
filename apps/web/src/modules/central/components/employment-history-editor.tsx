'use client';

import { useState } from 'react';
import { MAX_EMPREGOS } from '@vl6/shared';
import type { ActivityRole, BusinessPageKind, CentralEmploymentEntry } from '@vl6/domain';
import { Button, Input, Textarea } from '@vl6/ui';
import { FormField } from '@/components/forms/form-field';
import {
  deMesAno,
  ordenarFormacoes,
  paraMesAno,
  periodoPorExtenso,
} from '@/lib/membership/periodo-do-curriculo';
import { ItemDoCurriculo, MesAno } from './curriculo-item';
import { EmpresaNoBusiness } from './empresa-no-business';

interface EmploymentDraft {
  id: string;
  empresa: string;
  cargo: string;
  /** "AAAA-MM", "AAAA" ou vazio; nunca `Date` no rascunho do client. */
  inicio: string;
  fim: string;
  atual: boolean;
  descricao: string;
  pageId: string | null;
  /** Tipo da página a criar no Business ao salvar; `null` = não criar. */
  novaPagina: BusinessPageKind | null;
  /** Como entrar na lista de Irmãos da página; `null` = não incluir. */
  vinculo: ActivityRole | null;
}

function toDraft(entry: CentralEmploymentEntry): EmploymentDraft {
  return {
    id: entry.id,
    empresa: entry.empresa,
    cargo: entry.cargo ?? '',
    inicio: paraMesAno(entry.dataInicio, entry.inicioSemMes),
    fim: paraMesAno(entry.dataFim, entry.fimSemMes),
    atual: entry.atual,
    descricao: entry.descricao ?? '',
    pageId: entry.pageId ?? null,
    novaPagina: null,
    vinculo: null,
  };
}

function emBranco(item: EmploymentDraft): boolean {
  return ![item.empresa, item.cargo, item.inicio, item.fim, item.descricao].some((v) => v.trim());
}

/**
 * "Onde trabalhou" no modelo do LinkedIn, mesma lista usada pelo currículo do
 * VL6 Business (30/12/2026). Só a empresa é obrigatória, e ela pode ser ligada
 * à página do Business ou criada lá pelo botão "+". Mesmo componente no perfil
 * do próprio Irmão e no cadastro feito pela Gestão. `name` é o campo escondido
 * em JSON (`jsonArrayOrCurrent` nas Server Actions).
 */
export function EmploymentHistoryEditor({
  name,
  defaultValue,
  knownCompanies = [],
  paginasVinculadas = [],
  pelaGestao = false,
}: {
  name: string;
  defaultValue: CentralEmploymentEntry[];
  /** Empresas já cadastradas no tenant (por qualquer Irmão), para sugerir o mesmo nome. */
  knownCompanies?: string[];
  /** Páginas do Business em que o Irmão já aparece com atividade em vigor. */
  paginasVinculadas?: string[];
  pelaGestao?: boolean;
}) {
  const [items, setItems] = useState<EmploymentDraft[]>(() =>
    ordenarFormacoes(defaultValue).map(toDraft),
  );
  const [aberto, setAberto] = useState<string | null>(null);

  function update(id: string, patch: Partial<EmploymentDraft>) {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  function adicionar() {
    const novo: EmploymentDraft = {
      id: crypto.randomUUID(),
      empresa: '',
      cargo: '',
      inicio: '',
      fim: '',
      atual: true,
      descricao: '',
      pageId: null,
      novaPagina: null,
      vinculo: null,
    };
    setItems((current) => [novo, ...current.filter((item) => !emBranco(item))]);
    setAberto(novo.id);
  }

  const payload = items
    .filter((item) => !emBranco(item))
    .map((item) => {
      const inicio = deMesAno(item.inicio);
      const fim = deMesAno(item.atual ? '' : item.fim);
      return {
        id: item.id,
        empresa: item.empresa.trim(),
        cargo: item.cargo.trim() || null,
        dataInicio: inicio.data,
        inicioSemMes: inicio.semMes,
        dataFim: fim.data,
        fimSemMes: fim.semMes,
        atual: item.atual,
        descricao: item.descricao.trim() || null,
        pageId: item.pageId,
        novaPagina: item.pageId ? null : item.novaPagina,
        vinculo: item.atual && (item.pageId || item.novaPagina) ? item.vinculo : null,
      };
    });

  return (
    <div className="flex min-w-0 flex-col gap-3">
      {items.length < MAX_EMPREGOS && (
        <Button type="button" variant="outline" className="w-fit" onClick={adicionar}>
          + Adicionar trabalho
        </Button>
      )}
      {items.map((item) => (
        <ItemDoCurriculo
          key={item.id}
          titulo={item.cargo || item.empresa}
          subtitulo={item.cargo ? item.empresa : null}
          detalhe={
            [
              periodoPorExtenso(item.inicio, item.fim, item.atual, 'atual'),
              item.pageId ? 'no VL6 Business' : item.novaPagina ? 'página a criar ao salvar' : null,
            ]
              .filter(Boolean)
              .join(' · ') || null
          }
          aberto={aberto === item.id || (!emBranco(item) && !item.empresa.trim())}
          podeConcluir={Boolean(item.empresa.trim())}
          onAbrir={() => setAberto(item.id)}
          onConcluir={() => setAberto(null)}
          onRemover={() => setItems((current) => current.filter((i) => i.id !== item.id))}
        >
          <FormField label="Empresa, órgão ou instituição" htmlFor={`historico-empresa-${item.id}`}>
            <Input
              id={`historico-empresa-${item.id}`}
              list="historico-empresas-conhecidas"
              required={!emBranco(item)}
              maxLength={160}
              value={item.empresa}
              onChange={(e) => update(item.id, { empresa: e.target.value, pageId: null })}
            />
          </FormField>
          <EmpresaNoBusiness
            id={`historico-pagina-${item.id}`}
            empresa={item.empresa}
            pageId={item.pageId}
            novaPagina={item.novaPagina}
            atual={item.atual}
            vinculo={item.vinculo}
            jaVinculado={Boolean(item.pageId && paginasVinculadas.includes(item.pageId))}
            pelaGestao={pelaGestao}
            onVincular={(vinculo) => update(item.id, { vinculo })}
            onLigar={(p) =>
              update(item.id, {
                pageId: p?.id ?? null,
                novaPagina: null,
                ...(p ? { empresa: p.nome } : {}),
              })
            }
            onCriar={(novaPagina) => update(item.id, { novaPagina })}
          />
          <FormField label="Cargo ou função" htmlFor={`historico-cargo-${item.id}`}>
            <Input
              id={`historico-cargo-${item.id}`}
              maxLength={150}
              value={item.cargo}
              onChange={(e) => update(item.id, { cargo: e.target.value })}
            />
          </FormField>
          <label className="flex min-h-9 items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="h-5 w-5"
              checked={item.atual}
              onChange={(e) => update(item.id, { atual: e.target.checked })}
            />
            Trabalho aqui atualmente
          </label>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <MesAno
              id={`historico-inicio-${item.id}`}
              rotulo="Início"
              valor={item.inicio}
              onChange={(inicio) => update(item.id, { inicio })}
            />
            {!item.atual && (
              <MesAno
                id={`historico-fim-${item.id}`}
                rotulo="Término"
                valor={item.fim}
                onChange={(fim) => update(item.id, { fim })}
              />
            )}
          </div>
          <FormField
            label="O que fazia ou faz por lá (opcional)"
            htmlFor={`historico-descricao-${item.id}`}
          >
            <Textarea
              id={`historico-descricao-${item.id}`}
              rows={3}
              maxLength={1500}
              value={item.descricao}
              onChange={(e) => update(item.id, { descricao: e.target.value })}
            />
          </FormField>
        </ItemDoCurriculo>
      ))}
      <datalist id="historico-empresas-conhecidas">
        {knownCompanies.map((company) => (
          <option key={company} value={company} />
        ))}
      </datalist>
      <input type="hidden" name={name} value={JSON.stringify(payload)} />
    </div>
  );
}

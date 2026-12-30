'use client';

import { useState } from 'react';
import {
  EDUCATION_LEVEL_KEYS,
  EDUCATION_LEVEL_LABELS,
  MAX_FORMACOES,
  type EducationLevelKey,
} from '@vl6/shared';
import type { CentralEducationEntry } from '@vl6/domain';
import { Button, Input, Select, Textarea } from '@vl6/ui';
import { FormField } from '@/components/forms/form-field';
import {
  deMesAno,
  ordenarFormacoes,
  paraMesAno,
  periodoPorExtenso,
} from '@/lib/membership/periodo-do-curriculo';
import { ItemDoCurriculo, MesAno } from './curriculo-item';

interface EducationDraft {
  id: string;
  nivel: EducationLevelKey | '';
  instituicao: string;
  curso: string;
  /** "AAAA-MM", "AAAA" ou vazio; nunca `Date` no rascunho do client. */
  inicio: string;
  fim: string;
  atual: boolean;
  nota: string;
  atividades: string;
  descricao: string;
}

function toDraft(entry: CentralEducationEntry): EducationDraft {
  return {
    id: entry.id,
    nivel: entry.nivel ?? '',
    instituicao: entry.instituicao,
    curso: entry.curso ?? '',
    inicio: paraMesAno(entry.dataInicio, entry.inicioSemMes),
    fim: paraMesAno(entry.dataFim, entry.fimSemMes),
    atual: entry.atual,
    nota: entry.nota ?? '',
    atividades: entry.atividades ?? '',
    descricao: entry.descricao ?? '',
  };
}

function emptyDraft(): EducationDraft {
  return {
    id: crypto.randomUUID(),
    nivel: '',
    instituicao: '',
    curso: '',
    inicio: '',
    fim: '',
    atual: false,
    nota: '',
    atividades: '',
    descricao: '',
  };
}

/** Formação aberta e deixada em branco: não vai para o servidor nem trava o salvar. */
function emBranco({ id: _id, ...resto }: EducationDraft): boolean {
  return Object.values(resto).every((v) => v === false || (typeof v === 'string' && !v.trim()));
}

/**
 * Editor das formações no modelo do LinkedIn (pedido de Luís, 30/12/2026):
 * o Irmão acrescenta quantas tiver e só a instituição é obrigatória. Mesmo
 * componente no perfil do próprio Irmão e no cadastro feito pela Gestão.
 */
export function EducationHistoryEditor({
  name,
  defaultValue,
  knownInstitutions = [],
}: {
  name: string;
  defaultValue: CentralEducationEntry[];
  /** Instituições já cadastradas no tenant (por qualquer Irmão) — alimenta um `<datalist>`, reduz duplicação. */
  knownInstitutions?: string[];
}) {
  const [items, setItems] = useState<EducationDraft[]>(() =>
    ordenarFormacoes(defaultValue).map(toDraft),
  );
  const [aberto, setAberto] = useState<string | null>(null);

  function update(id: string, patch: Partial<EducationDraft>) {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  function adicionar() {
    const nova = emptyDraft();
    setItems((current) => [nova, ...current.filter((item) => !emBranco(item))]);
    setAberto(nova.id);
  }

  const payload = items
    .filter((item) => !emBranco(item))
    .map((item) => {
      const inicio = deMesAno(item.inicio);
      const fim = deMesAno(item.atual ? '' : item.fim);
      return {
        id: item.id,
        nivel: item.nivel || null,
        instituicao: item.instituicao.trim(),
        curso: item.curso.trim() || null,
        dataInicio: inicio.data,
        inicioSemMes: inicio.semMes,
        dataFim: fim.data,
        fimSemMes: fim.semMes,
        atual: item.atual,
        nota: item.nota.trim() || null,
        atividades: item.atividades.trim() || null,
        descricao: item.descricao.trim() || null,
      };
    });

  return (
    <div className="flex min-w-0 flex-col gap-3">
      {items.length < MAX_FORMACOES && (
        <Button type="button" variant="outline" className="w-fit" onClick={adicionar}>
          + Adicionar formação
        </Button>
      )}
      {items.map((item) => (
        <ItemDoCurriculo
          key={item.id}
          titulo={item.instituicao}
          subtitulo={[item.nivel ? EDUCATION_LEVEL_LABELS[item.nivel] : null, item.curso]
            .filter(Boolean)
            .join(', ')}
          detalhe={periodoPorExtenso(item.inicio, item.fim, item.atual)}
          // Sem a instituição, o cartão não fecha: o campo obrigatório nunca some da tela.
          aberto={aberto === item.id || (!emBranco(item) && !item.instituicao.trim())}
          podeConcluir={Boolean(item.instituicao.trim())}
          onAbrir={() => setAberto(item.id)}
          onConcluir={() => setAberto(null)}
          onRemover={() => setItems((current) => current.filter((i) => i.id !== item.id))}
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormField label="Instituição de ensino" htmlFor={`formacao-instituicao-${item.id}`}>
              <Input
                id={`formacao-instituicao-${item.id}`}
                list="formacao-instituicoes-conhecidas"
                placeholder="Ex.: Universidade de Rio Verde"
                required={!emBranco(item)}
                maxLength={150}
                value={item.instituicao}
                onChange={(e) => update(item.id, { instituicao: e.target.value })}
              />
            </FormField>
            <FormField label="Nível (opcional)" htmlFor={`formacao-nivel-${item.id}`}>
              <Select
                id={`formacao-nivel-${item.id}`}
                value={item.nivel}
                onChange={(e) =>
                  update(item.id, { nivel: e.target.value as EducationLevelKey | '' })
                }
              >
                <option value="">Selecione</option>
                {EDUCATION_LEVEL_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {EDUCATION_LEVEL_LABELS[key]}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="Curso ou área de estudo" htmlFor={`formacao-curso-${item.id}`}>
              <Input
                id={`formacao-curso-${item.id}`}
                placeholder="Ex.: Direito"
                maxLength={150}
                value={item.curso}
                onChange={(e) => update(item.id, { curso: e.target.value })}
              />
            </FormField>
            <FormField label="Nota (opcional)" htmlFor={`formacao-nota-${item.id}`}>
              <Input
                id={`formacao-nota-${item.id}`}
                maxLength={80}
                value={item.nota}
                onChange={(e) => update(item.id, { nota: e.target.value })}
              />
            </FormField>
            <MesAno
              id={`formacao-inicio-${item.id}`}
              rotulo="Início"
              valor={item.inicio}
              onChange={(inicio) => update(item.id, { inicio })}
            />
            {!item.atual && (
              <MesAno
                id={`formacao-fim-${item.id}`}
                rotulo="Término (ou previsão)"
                anosAFrente={10}
                valor={item.fim}
                onChange={(fim) => update(item.id, { fim })}
              />
            )}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={item.atual}
              onChange={(e) =>
                update(item.id, {
                  atual: e.target.checked,
                  fim: e.target.checked ? '' : item.fim,
                })
              }
            />
            Ainda estou cursando
          </label>
          <FormField
            label="Atividades e grupos (opcional)"
            htmlFor={`formacao-atividades-${item.id}`}
          >
            <Input
              id={`formacao-atividades-${item.id}`}
              placeholder="Ex.: centro acadêmico, monitoria"
              maxLength={500}
              value={item.atividades}
              onChange={(e) => update(item.id, { atividades: e.target.value })}
            />
          </FormField>
          <FormField label="Descrição (opcional)" htmlFor={`formacao-descricao-${item.id}`}>
            <Textarea
              id={`formacao-descricao-${item.id}`}
              rows={3}
              maxLength={1000}
              value={item.descricao}
              onChange={(e) => update(item.id, { descricao: e.target.value })}
            />
          </FormField>
        </ItemDoCurriculo>
      ))}
      <datalist id="formacao-instituicoes-conhecidas">
        {knownInstitutions.map((institution) => (
          <option key={institution} value={institution} />
        ))}
      </datalist>
      <input type="hidden" name={name} value={JSON.stringify(payload)} />
    </div>
  );
}

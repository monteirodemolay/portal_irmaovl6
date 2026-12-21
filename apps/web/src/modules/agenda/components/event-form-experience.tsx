'use client';

import Link from '@/components/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_LABELS,
  suggestEventDefaults,
  type EventDefaults,
  type EventSuggestion,
  type EventTemplate,
} from '../lib/suggest-event-defaults';

function setNativeValue(element: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  setter?.call(element, value);
  element.dispatchEvent(new Event('input', { bubbles: true }));
}

function setNativeSelectValue(element: HTMLSelectElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')?.set;
  setter?.call(element, value);
  element.dispatchEvent(new Event('change', { bubbles: true }));
}

export function EventFormExperience({
  children,
  templates = [],
  cancelHref = '/admin/publicacoes',
}: {
  children: React.ReactNode;
  /** Acontecimentos anteriores usados para sugerir o preenchimento. */
  templates?: EventTemplate[];
  cancelHref?: string;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [formReady, setFormReady] = useState(false);
  const [typed, setTyped] = useState({ tipo: '', titulo: '' });
  const [dismissed, setDismissed] = useState<string | null>(null);
  const [applied, setApplied] = useState<string | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const form = root.querySelector('form');
    if (!form) return;

    setFormReady(true);

    const tipoField = form.querySelector<HTMLSelectElement>('select[name="tipo"]');
    const tituloField = form.querySelector<HTMLInputElement>('input[name="titulo"]');
    const readTyped = () =>
      setTyped({ tipo: tipoField?.value ?? '', titulo: tituloField?.value ?? '' });
    readTyped();
    tipoField?.addEventListener('change', readTyped);
    tituloField?.addEventListener('input', readTyped);
    return () => {
      tipoField?.removeEventListener('change', readTyped);
      tituloField?.removeEventListener('input', readTyped);
    };
  }, []);

  const suggestion = useMemo<EventSuggestion | null>(
    () => (templates.length ? suggestEventDefaults(templates, typed) : null),
    [templates, typed],
  );
  const suggestionKey = suggestion ? `${suggestion.source.id}` : null;

  function applySuggestion(found: EventSuggestion) {
    const form = rootRef.current?.querySelector('form');
    if (!form) return;
    const fill = (name: string, value: string, onlyIfEmpty: boolean) => {
      const field = form.querySelector<HTMLInputElement>(`input[name="${name}"]`);
      if (field && (!onlyIfEmpty || !field.value.trim())) setNativeValue(field, value);
    };
    const d: EventDefaults = found.defaults;
    if (d.local) {
      // O Local é uma lista: só troca se o local repetido estiver nela.
      const select = form.querySelector<HTMLSelectElement>('select[name="local"]');
      if (select && [...select.options].some((option) => option.value === d.local)) {
        setNativeSelectValue(select, d.local);
      }
    }
    if (d.traje) fill('traje', d.traje, true);
    if (d.chegadaSugerida) fill('chegadaSugerida', d.chegadaSugerida, true);
    if (d.capacidadeMaxima) fill('capacidadeMaxima', String(d.capacidadeMaxima), true);
    if (d.exigeConfirmacaoPresenca) {
      const box = form.querySelector<HTMLInputElement>('input[name="exigeConfirmacaoPresenca"]');
      if (box && !box.checked) box.click();
    }
    // Os campos de traje, chegada e capacidade ficam em "Mais opções": abre o
    // bloco para o Irmão ver o que foi preenchido.
    if (d.traje || d.chegadaSugerida || d.capacidadeMaxima) {
      form.querySelector('details[data-mais-opcoes]')?.setAttribute('open', '');
    }
    setApplied(found.source.id);
  }

  function submitForm() {
    const form = rootRef.current?.querySelector<HTMLFormElement>('form');
    form?.requestSubmit();
  }

  return (
    <div ref={rootRef} data-event-form-experience className="space-y-5">
      <div className="grid gap-3 md:grid-cols-3">
        <div className="border-accent bg-accent/10 rounded-2xl border p-4">
          <p className="text-accent text-xs font-semibold uppercase tracking-wide">1 · Essencial</p>
          <p className="mt-1 font-semibold">Registre o fato</p>
          <p className="text-muted mt-1 text-xs">
            Tipo, título, data e local são a base do Acontecimento.
          </p>
        </div>
        <div className="border-border bg-surface rounded-2xl border p-4">
          <p className="text-muted text-xs font-semibold uppercase tracking-wide">
            2 · Complementos
          </p>
          <p className="mt-1 font-semibold">Complete quando souber</p>
          <p className="text-muted mt-1 text-xs">
            Descrição, presença, traje e anexos podem ser incluídos sem pressa.
          </p>
        </div>
        <div className="border-border bg-surface rounded-2xl border p-4">
          <p className="text-muted text-xs font-semibold uppercase tracking-wide">
            3 · Depois do evento
          </p>
          <p className="mt-1 font-semibold">Construa a memória</p>
          <p className="text-muted mt-1 text-xs">
            Notícia, fotos, vídeos, documentos e Acervo ficam na mesma Ficha.
          </p>
        </div>
      </div>

      {formReady && suggestion && suggestionKey !== dismissed && suggestionKey !== applied && (
        <div
          role="region"
          aria-label="Sugestão de preenchimento"
          className="border-accent/40 bg-accent/5 flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <p className="font-semibold">Repetir dados de “{suggestion.source.titulo}”?</p>
            <p className="text-muted mt-1 text-sm">
              {suggestion.reason[0]!.toUpperCase() + suggestion.reason.slice(1)}, em{' '}
              {new Intl.DateTimeFormat('pt-BR', {
                timeZone: 'America/Sao_Paulo',
                dateStyle: 'short',
              }).format(new Date(suggestion.source.dataInicio))}
              . Preenche:{' '}
              {(Object.keys(suggestion.defaults) as (keyof EventDefaults)[])
                .map((key) => DEFAULT_LABELS[key])
                .join(', ')}
              . Data e título não mudam; traje, chegada e capacidade só entram se estiverem vazios.
            </p>
          </div>
          <div className="flex shrink-0 gap-2">
            <button
              type="button"
              onClick={() => applySuggestion(suggestion)}
              className="bg-primary min-h-11 rounded-xl px-4 py-2 text-sm font-semibold text-white"
            >
              Preencher
            </button>
            <button
              type="button"
              onClick={() => setDismissed(suggestionKey)}
              className="border-border min-h-11 rounded-xl border px-4 py-2 text-sm font-medium"
            >
              Ignorar
            </button>
          </div>
        </div>
      )}
      {applied && (
        <p role="status" className="text-sm text-emerald-800">
          Dados repetidos do acontecimento anterior. Confira data e horário antes de salvar.
        </p>
      )}

      <div className="border-border bg-surface rounded-2xl border p-5 md:p-6">{children}</div>

      {formReady && (
        <div className="border-border bg-surface/95 sticky bottom-3 z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3 shadow-xl backdrop-blur">
          <p className="text-muted hidden text-sm md:block">
            As ações permanecem disponíveis enquanto você preenche.
          </p>
          <div className="ml-auto flex items-center gap-2">
            <Link
              href={cancelHref}
              className="border-border min-h-11 rounded-xl border px-4 py-2.5 text-sm font-semibold"
            >
              Cancelar
            </Link>
            <button
              type="button"
              onClick={submitForm}
              className="bg-primary min-h-11 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
            >
              Salvar e continuar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

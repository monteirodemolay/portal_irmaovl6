'use client';

import Link from '@/components/link';
import { gestaoUi as ui, normalizarBusca } from '@/components/gestao-ui';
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
  repetirHref,
}: {
  children: React.ReactNode;
  /** Acontecimentos anteriores usados para sugerir o preenchimento. */
  templates?: EventTemplate[];
  /** Endereço do registro; com ele aparece "Repetir um acontecimento anterior". */
  repetirHref?: string;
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

  return (
    <div ref={rootRef} data-event-form-experience className="space-y-5">
      {repetirHref && templates.length > 0 && (
        <RepetirAnterior templates={templates} href={repetirHref} />
      )}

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

      {children}
    </div>
  );
}

const DIA = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  dateStyle: 'short',
});

function RepetirAnterior({ templates, href }: { templates: EventTemplate[]; href: string }) {
  const [busca, setBusca] = useState('');
  const termo = normalizarBusca(busca.trim());
  const achados = templates
    .filter(
      (t) =>
        !termo ||
        normalizarBusca(`${t.titulo} ${DIA.format(new Date(t.dataInicio))}`).includes(termo),
    )
    .slice(0, 6);
  return (
    <details className="rounded-2xl border border-[#e7dfca] bg-[#fbf7ec] p-4">
      <summary className="flex min-h-9 cursor-pointer items-center font-extrabold text-[#0b1f3a]">
        Repetir um acontecimento anterior
      </summary>
      <input
        type="search"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        aria-label="Buscar acontecimento para repetir"
        placeholder="Buscar pelo título ou pela data"
        className={`${ui.campo} mt-3`}
      />
      <ul className="m-0 mt-3 grid list-none gap-2 p-0">
        {achados.map((t) => (
          <li key={t.id}>
            <Link href={`${href}?repetir=${t.id}`} className={`${ui.link} block`}>
              <span className={ui.linkTitulo}>{t.titulo}</span>
              <span className={ui.linkTexto}>{DIA.format(new Date(t.dataInicio))}</span>
            </Link>
          </li>
        ))}
      </ul>
      {achados.length === 0 && (
        <p className={`${ui.texto} mt-3`}>Nenhum acontecimento encontrado.</p>
      )}
    </details>
  );
}

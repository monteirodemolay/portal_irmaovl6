'use client';

import { useActionState, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { eventLocationKey, VL6_LODGE_LOCATION, VL6_TEMPLE_LOCATION } from '@vl6/shared';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  Select,
} from '@vl6/ui';
import { FormField } from '@/components/forms/form-field';
import {
  createEventLocationAction,
  type EventLocationActionState,
  type EventLocationOption,
} from '../actions/event-location-actions';

/**
 * Campo Local do evento: escolha na lista de Locais dos eventos, com o
 * Templo escolhido de saída, e o botão "Novo local" para cadastrar o que
 * faltar sem sair do evento (mesmo modelo da "Nova categoria" da
 * Biblioteca). O evento continua gravando o nome do local em `local`.
 */
export function EventLocationField({
  locations,
  defaultValue,
  label = 'Local',
  description,
  allowEmpty = false,
  canCreate = true,
  name = 'local',
  id,
}: {
  locations: EventLocationOption[];
  /** Local já gravado no evento; vazio usa o local padrão (Templo). */
  defaultValue?: string | null;
  label?: string;
  description?: string;
  /** Recesso: oferece "Sem local". */
  allowEmpty?: boolean;
  canCreate?: boolean;
  name?: string;
  id?: string;
}) {
  const generatedId = useId();
  const fieldId = id ?? `${generatedId}-local`;
  const [options, setOptions] = useState(locations);
  const padrao = options.find((l) => l.padrao)?.nome ?? VL6_TEMPLE_LOCATION;
  const inicial = defaultValue?.trim() ?? '';
  const [value, setValue] = useState(() => {
    if (!inicial) return allowEmpty ? '' : padrao;
    if (allowEmpty && eventLocationKey(inicial) === eventLocationKey(VL6_LODGE_LOCATION)) return '';
    const known = locations.find((l) => eventLocationKey(l.nome) === eventLocationKey(inicial));
    return known?.nome ?? inicial;
  });
  const [open, setOpen] = useState(false);

  // Recesso liga/desliga "Sem local" sem recarregar o formulário.
  useEffect(() => {
    if (!allowEmpty && value === '') setValue(padrao);
  }, [allowEmpty, padrao, value]);

  const listed = useMemo(() => {
    const known = new Set(options.map((l) => eventLocationKey(l.nome)));
    const extra = value && !known.has(eventLocationKey(value)) ? value : null;
    return { extra };
  }, [options, value]);
  const selected = options.find((l) => l.nome === value);

  return (
    <FormField
      label={label}
      htmlFor={fieldId}
      description={
        description ??
        (selected?.endereco ? `Endereço: ${selected.endereco}` : 'Escolha um local da lista.')
      }
    >
      <div className="flex flex-col gap-2 sm:flex-row">
        <Select
          id={fieldId}
          name={name}
          required={!allowEmpty}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className="min-w-0 flex-1"
          data-event-location-select
        >
          {allowEmpty && <option value="">Sem local (fica {VL6_LODGE_LOCATION})</option>}
          {options.map((location) => (
            <option key={location.id} value={location.nome}>
              {location.nome}
            </option>
          ))}
          {listed.extra && (
            <option value={listed.extra}>{listed.extra} (fora da lista atual)</option>
          )}
        </Select>
        {canCreate && (
          <Button type="button" variant="outline" onClick={() => setOpen(true)}>
            Novo local
          </Button>
        )}
      </div>
      {canCreate && (
        <NewEventLocationDialog
          open={open}
          onOpenChange={setOpen}
          onCreated={(location) => {
            setOptions((current) =>
              current.some((l) => l.id === location.id)
                ? current.map((l) => (l.id === location.id ? location : l))
                : [...current, location].sort((a, b) =>
                    a.padrao !== b.padrao
                      ? a.padrao
                        ? -1
                        : 1
                      : a.nome.localeCompare(b.nome, 'pt-BR'),
                  ),
            );
            setValue(location.nome);
          }}
        />
      )}
    </FormField>
  );
}

function NewEventLocationDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (location: EventLocationOption) => void;
}) {
  const [state, formAction] = useActionState<EventLocationActionState, FormData>(
    createEventLocationAction,
    { error: null },
  );
  const formRef = useRef<HTMLFormElement>(null);
  const handled = useRef<EventLocationActionState | null>(null);
  const baseId = useId();

  useEffect(() => {
    if (!state.location || handled.current === state) return;
    handled.current = state;
    formRef.current?.reset();
    onCreated(state.location);
    onOpenChange(false);
  }, [onCreated, onOpenChange, state]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo local</DialogTitle>
          <DialogDescription>
            O local entra na lista e já fica escolhido neste evento.
          </DialogDescription>
        </DialogHeader>
        <form ref={formRef} action={formAction} className="flex flex-col gap-4">
          <FormField label="Nome do local" htmlFor={`${baseId}-nome`}>
            <Input id={`${baseId}-nome`} name="nome" required maxLength={200} />
          </FormField>
          <FormField
            label="Endereço (opcional)"
            htmlFor={`${baseId}-endereco`}
            description="Com endereço, a página do evento mostra Abrir no mapa."
          >
            <Input id={`${baseId}-endereco`} name="endereco" maxLength={300} />
          </FormField>
          {state.error && <p className="text-sm text-red-600">{state.error}</p>}
          <SubmitButton />
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full sm:w-fit">
      {pending ? 'Cadastrando…' : 'Cadastrar local'}
    </Button>
  );
}

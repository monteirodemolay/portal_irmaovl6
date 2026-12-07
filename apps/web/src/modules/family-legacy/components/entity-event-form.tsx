'use client';

import { useActionState, useRef, useState, useTransition } from 'react';
import { EVENT_KIND_LABELS } from '@vl6/shared';
import { Button, Card, CardContent, Input, Select } from '@vl6/ui';
import { FormField } from '@/components/forms/form-field';
import {
  createParamasonicEntityEventAction,
  removeParamasonicEntityEventAction,
  type ParamasonicEntityEventState,
} from '../actions/paramasonic-entity-event-actions';

const INITIAL: ParamasonicEntityEventState = { error: null };
const KINDS = ['evento', 'curso', 'palestra', 'confraternizacao'] as const;

/** Criação de evento pelo gestor da entidade. O evento nasce vinculado à entidade. */
export function EntityEventForm({ entityId }: { entityId: string }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(
    async (prev: ParamasonicEntityEventState, formData: FormData) => {
      const result = await createParamasonicEntityEventAction(entityId, prev, formData);
      if (!result.error) formRef.current?.reset();
      return result;
    },
    INITIAL,
  );

  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-4">
        <div>
          <h3 className="font-display text-base font-semibold">Novo evento da entidade</h3>
          <p className="text-muted text-xs">
            Horário de Brasília. Não escreva nome de menores no título nem na descrição.
          </p>
        </div>
        <form ref={formRef} action={formAction} className="grid gap-3 sm:grid-cols-2">
          <FormField label="Título" htmlFor="ev-titulo">
            <Input id="ev-titulo" name="titulo" required minLength={3} maxLength={120} />
          </FormField>
          <FormField label="Tipo" htmlFor="ev-tipo">
            <Select id="ev-tipo" name="tipo" defaultValue="evento">
              {KINDS.map((k) => (
                <option key={k} value={k}>
                  {EVENT_KIND_LABELS[k]}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Início" htmlFor="ev-inicio">
            <Input id="ev-inicio" name="dataInicio" type="datetime-local" required />
          </FormField>
          <FormField label="Término (opcional)" htmlFor="ev-fim">
            <Input id="ev-fim" name="dataFim" type="datetime-local" />
          </FormField>
          <FormField label="Local" htmlFor="ev-local">
            <Input id="ev-local" name="local" required maxLength={160} />
          </FormField>
          <FormField label="Quem pode ver" htmlFor="ev-acesso">
            <Select id="ev-acesso" name="nivelAcesso" defaultValue="irmaos">
              <option value="irmaos">Irmãos e paramaçônicos logados</option>
              <option value="membros_loja">Membros da Loja</option>
              <option value="publico">Público (também no site da Loja)</option>
            </Select>
          </FormField>
          <FormField label="Descrição (opcional)" htmlFor="ev-desc">
            <Input id="ev-desc" name="descricao" maxLength={500} />
          </FormField>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="exigeConfirmacaoPresenca" />
            Pedir confirmação de presença
          </label>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={pending}>
              Criar evento
            </Button>
          </div>
        </form>
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      </CardContent>
    </Card>
  );
}

export function EntityEventRemoveButton({
  entityId,
  eventId,
}: {
  entityId: string;
  eventId: string;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="inline-flex items-center gap-2">
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={pending}
        onClick={() => {
          if (!window.confirm('Remover este evento da agenda da entidade?')) return;
          startTransition(async () => {
            const result = await removeParamasonicEntityEventAction(entityId, eventId);
            setError(result.error);
          });
        }}
      >
        Remover
      </Button>
      {error && <span className="text-xs text-red-600">{error}</span>}
    </span>
  );
}

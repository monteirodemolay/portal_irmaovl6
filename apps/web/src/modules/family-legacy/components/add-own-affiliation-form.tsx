'use client';

import { useActionState } from 'react';
import { Button, Card, CardContent, Input, Select } from '@vl6/ui';
import { FormField } from '@/components/forms/form-field';
import {
  addOwnParamasonicAffiliationAction,
  type ParamasonicEntityActionState,
} from '../actions/paramasonic-entity-actions';

const INITIAL: ParamasonicEntityActionState = { error: null };

/**
 * O Maçom ativo inclui a própria afiliação a uma entidade paramaçônica da
 * Loja (ex.: foi DeMolay no Capítulo). Não precisa de permissão especial; ela
 * passa a aparecer na trajetória dele e na lista de integrantes da entidade.
 */
export function AddOwnAffiliationForm({
  entities,
}: {
  entities: Array<{ id: string; name: string }>;
}) {
  const [state, formAction, pending] = useActionState(addOwnParamasonicAffiliationAction, INITIAL);

  if (entities.length === 0) return null;
  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-4">
        <div>
          <h2 className="font-display text-base font-semibold">Minha afiliação paramaçônica</h2>
          <p className="text-muted text-xs">
            Foi ou é integrante de uma entidade da Loja? Inclua aqui e ela aparece no seu perfil e
            na lista de integrantes da entidade.
          </p>
        </div>
        <form action={formAction} className="grid gap-3 sm:grid-cols-4">
          <FormField label="Entidade" htmlFor="own-entityId">
            <Select id="own-entityId" name="entityId" defaultValue="" required>
              <option value="" disabled>
                Escolha
              </option>
              {entities.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Cargo (opcional)" htmlFor="own-cargo">
            <Input id="own-cargo" name="cargo" />
          </FormField>
          <FormField label="Ingresso (opcional)" htmlFor="own-dataIngresso">
            <Input id="own-dataIngresso" name="dataIngresso" type="date" />
          </FormField>
          <div className="flex items-end">
            <Button type="submit" disabled={pending}>
              {pending ? 'Incluindo...' : 'Incluir afiliação'}
            </Button>
          </div>
        </form>
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      </CardContent>
    </Card>
  );
}

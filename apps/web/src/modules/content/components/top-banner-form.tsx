'use client';

import { useActionState, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Textarea } from '@vl6/ui';
import { FormField } from '@/components/forms/form-field';
import {
  saveTopBannerAction,
  toggleTopBannerAction,
  type TopBannerActionState,
} from '../actions/top-banner-actions';
import type { TopBanner } from '@/modules/public-home/lib/top-banner';

const initialState: TopBannerActionState = { error: null, success: null };

export function TopBannerForm({ banner }: { banner: TopBanner }) {
  const [state, formAction] = useActionState(saveTopBannerAction, initialState);
  const [toggleState, toggleAction] = useActionState(toggleTopBannerAction, initialState);
  const [texto, setTexto] = useState(banner.texto);
  const [ativo, setAtivo] = useState(banner.ativo);

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Prévia da faixa</CardTitle>
        </CardHeader>
        <CardContent>
          {ativo && texto.trim() ? (
            <div className="flex items-center justify-center gap-2 rounded-xl bg-[#13234f] px-4 py-3 text-center text-sm text-[#efe6cf]">
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#e3c57a]" aria-hidden="true" />
              <span>{texto}</span>
            </div>
          ) : (
            <p className="rounded-xl border border-dashed px-4 py-5 text-center text-sm text-muted-foreground">
              A faixa está retirada e não aparece no site.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Texto e período</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={formAction} className="flex flex-col gap-5">
            <FormField
              label="Texto do aviso"
              htmlFor="texto"
              description="Texto curto, exibido no topo do site público."
            >
              <Textarea
                id="texto"
                name="texto"
                value={texto}
                onChange={(event) => setTexto(event.target.value)}
                maxLength={240}
                rows={3}
                required
              />
            </FormField>
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField
                label="Data de início"
                htmlFor="inicio"
                description="Deixe vazio se já começou."
              >
                <Input id="inicio" name="inicio" type="date" defaultValue={banner.inicio} />
              </FormField>
              <FormField
                label="Data de saída"
                htmlFor="saida"
                description="A faixa some no início desse dia."
              >
                <Input id="saida" name="saida" type="date" defaultValue={banner.saida} />
              </FormField>
            </div>
            <label className="flex min-h-11 items-center gap-3 text-sm font-medium">
              <input
                type="checkbox"
                name="ativo"
                value="true"
                checked={ativo}
                onChange={(event) => setAtivo(event.target.checked)}
                className="h-5 w-5"
              />
              Mostrar no site
            </label>
            {state.error && <p className="text-sm text-red-600">{state.error}</p>}
            {state.success && <p className="text-sm text-green-700">{state.success}</p>}
            <SaveButton />
          </form>
        </CardContent>
      </Card>

      <form action={toggleAction} className="flex flex-col gap-3">
        <input type="hidden" name="ativo" value={banner.ativo ? 'false' : 'true'} />
        {toggleState.error && <p className="text-sm text-red-600">{toggleState.error}</p>}
        {toggleState.success && <p className="text-sm text-green-700">{toggleState.success}</p>}
        <ToggleButton ativo={banner.ativo} />
      </form>
    </div>
  );
}

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="min-h-11 w-full sm:w-fit">
      {pending ? 'Salvando…' : 'Salvar aviso'}
    </Button>
  );
}

function ToggleButton({ ativo }: { ativo: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant="outline"
      disabled={pending}
      className="min-h-11 w-full sm:w-fit"
    >
      {pending ? 'Aguarde…' : ativo ? 'Retirar agora' : 'Voltar a mostrar'}
    </Button>
  );
}

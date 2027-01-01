'use client';

import { useActionState, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Textarea } from '@vl6/ui';
import { FormField } from '@/components/forms/form-field';
import { saveTopBannerAction, type TopBannerActionState } from '../actions/top-banner-actions';
import type { TopBanner } from '@/modules/content/lib/top-banner';

const initialState: TopBannerActionState = { error: null, success: null };

export function TopBannerForm({ banner }: { banner: TopBanner }) {
  const [state, formAction] = useActionState(saveTopBannerAction, initialState);
  const [texto, setTexto] = useState(banner.texto);

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Prévia da faixa</CardTitle>
        </CardHeader>
        <CardContent>
          {texto.trim() ? (
            <div className="flex items-center justify-center gap-2 rounded-xl bg-[#13234f] px-4 py-3 text-center text-sm text-[#efe6cf]">
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#e3c57a]" aria-hidden="true" />
              <span>{texto}</span>
            </div>
          ) : (
            <p className="text-muted-foreground rounded-xl border border-dashed px-4 py-5 text-center text-sm">
              Escreva o texto para ver a faixa.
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
            {state.error && <p className="text-sm text-red-600">{state.error}</p>}
            {state.success && <p className="text-sm text-green-700">{state.success}</p>}
            <SaveButtons />
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function SaveButtons() {
  const { pending } = useFormStatus();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button type="submit" name="ativo" value="true" disabled={pending}>
        {pending ? 'Salvando…' : 'Salvar e publicar'}
      </Button>
      <Button type="submit" name="ativo" value="false" variant="outline" disabled={pending}>
        Salvar como rascunho
      </Button>
    </div>
  );
}

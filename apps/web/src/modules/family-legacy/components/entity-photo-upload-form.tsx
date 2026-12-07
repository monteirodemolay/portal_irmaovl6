'use client';

import { useActionState } from 'react';
import { IMAGE_AUTHORIZATION_KINDS, IMAGE_AUTHORIZATION_LABELS } from '@vl6/shared';
import { Button, Card, CardContent, Input, Select } from '@vl6/ui';
import { FormField } from '@/components/forms/form-field';
import {
  addParamasonicEntityPhotoAction,
  type ParamasonicEntityPhotoState,
} from '../actions/paramasonic-entity-photo-actions';

const INITIAL: ParamasonicEntityPhotoState = { error: null };

/** Envio de foto pelo gestor da entidade. Exige a declaração de autorização de imagem. */
export function EntityPhotoUploadForm({ entityId }: { entityId: string }) {
  const [state, formAction, pending] = useActionState(
    addParamasonicEntityPhotoAction.bind(null, entityId),
    INITIAL,
  );

  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-4">
        <div>
          <h3 className="font-display text-base font-semibold">Enviar foto</h3>
          <p className="text-muted text-xs">
            As fotos ficam só no Portal, para quem tem senha. Qualquer membro pode denunciar uma
            foto, e ela sai de circulação até a Administração decidir. Não escreva o nome de menores
            na legenda.
          </p>
        </div>
        <form action={formAction} className="grid gap-3 sm:grid-cols-2">
          <FormField label="Foto (JPEG, PNG ou WebP, até 8 MB)" htmlFor="photo-file">
            <Input
              id="photo-file"
              name="file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              required
            />
          </FormField>
          <FormField label="Legenda (sem nome de menores)" htmlFor="photo-legenda">
            <Input id="photo-legenda" name="legenda" maxLength={200} />
          </FormField>
          <FormField
            label="Autorização de imagem (obrigatória só para o site público)"
            htmlFor="photo-auth"
          >
            <Select id="photo-auth" name="authorizationKind" defaultValue="">
              <option value="">Sem declaração (só no Portal)</option>
              {IMAGE_AUTHORIZATION_KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {IMAGE_AUTHORIZATION_LABELS[kind]}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Observação da autorização (opcional)" htmlFor="photo-auth-note">
            <Input id="photo-auth-note" name="authorizationNote" maxLength={200} />
          </FormField>
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" name="publicarNoSite" />
            Exibir também no site público da Loja (exige a autorização ao lado; para menores, do
            responsável legal)
          </label>
          <div className="flex gap-2 sm:col-span-2">
            <Button type="submit" name="situacao" value="publicado" disabled={pending}>
              Salvar e publicar
            </Button>
            <Button
              type="submit"
              name="situacao"
              value="rascunho"
              variant="outline"
              disabled={pending}
            >
              Salvar como rascunho
            </Button>
          </div>
        </form>
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      </CardContent>
    </Card>
  );
}

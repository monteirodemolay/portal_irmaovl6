'use client';

import { useActionState, useEffect, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Button, Camera, Textarea } from '@vl6/ui';
import { FormField } from '@/components/forms/form-field';
import {
  submitArchiveContributionAction,
  type ArchiveContributionActionState,
} from '../actions/archive-contribution-actions';

const EMPTY_STATE: ArchiveContributionActionState = { error: null, ok: false };
const MAX_PHOTOS = 20;

/**
 * Envio de fotos do celular para um evento específico. Seleção múltipla
 * com prévia; cada foto entra como contribuição pendente e só aparece no
 * álbum do evento depois da curadoria da Administração.
 */
export function EventPhotoContributionForm({ eventId }: { eventId: string }) {
  const [attempt, setAttempt] = useState(0);
  return (
    <FormAttempt key={attempt} eventId={eventId} onRestart={() => setAttempt((n) => n + 1)} />
  );
}

function FormAttempt({ eventId, onRestart }: { eventId: string; onRestart: () => void }) {
  const [state, formAction] = useActionState(submitArchiveContributionAction, EMPTY_STATE);
  const [previews, setPreviews] = useState<string[]>([]);
  const [count, setCount] = useState(0);

  useEffect(() => {
    return () => previews.forEach((url) => URL.revokeObjectURL(url));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (state.ok) {
    return (
      <div className="border-border bg-surface rounded-[16px] border p-6 text-center">
        <p className="font-display text-lg font-semibold">Fotos enviadas, obrigado, Irmão!</p>
        <p className="text-muted mt-1 text-sm leading-6">
          A Administração vai conferir se as fotos são deste evento e publicar as aprovadas no
          álbum. Acompanhe o status das suas fotos abaixo.
        </p>
        <Button className="mt-4" onClick={onRestart}>
          Enviar mais fotos
        </Button>
      </div>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="eventId" value={eventId} />
      <input type="hidden" name="tipo" value="fotografia" />
      <input type="hidden" name="titulo" value="Foto do evento" />

      <FormField
        label="Fotos do seu celular"
        htmlFor="arquivos"
        description={`Selecione até ${MAX_PHOTOS} fotos deste evento, de até 10 MB cada.`}
      >
        <input
          id="arquivos"
          name="arquivos"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          required
          className="border-border bg-surface w-full rounded border px-3 py-3 text-sm"
          onChange={(event) => {
            const files = [...(event.target.files ?? [])].slice(0, MAX_PHOTOS);
            previews.forEach((url) => URL.revokeObjectURL(url));
            setPreviews(files.map((file) => URL.createObjectURL(file)));
            setCount(files.length);
          }}
        />
      </FormField>

      {previews.length > 0 && (
        <div>
          <p className="text-muted text-sm">
            {count} {count === 1 ? 'foto selecionada' : 'fotos selecionadas'}
          </p>
          <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {previews.map((url, index) => (
              // Prévia local do arquivo escolhido, antes do envio.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={url}
                src={url}
                alt={`Foto ${index + 1} selecionada`}
                className="border-border aspect-square w-full rounded-lg border object-cover"
              />
            ))}
          </div>
        </div>
      )}

      <FormField
        label="Legenda (opcional)"
        htmlFor="descricao"
        description="Um contexto curto ajuda a Administração a identificar o momento da foto."
      >
        <Textarea id="descricao" name="descricao" rows={3} maxLength={4000} />
      </FormField>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      <SubmitButton disabled={count === 0} />
    </form>
  );
}

function SubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={disabled || pending} className="w-full sm:w-fit">
      <Camera size={16} />
      {pending ? 'Enviando fotos…' : 'Enviar fotos para curadoria'}
    </Button>
  );
}

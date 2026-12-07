'use client';

import { useActionState } from 'react';
import { Button, Input, Select } from '@vl6/ui';
import {
  reportGalleryMediaAction,
  type GalleryReportState,
} from '../actions/gallery-report-actions';

const INITIAL: GalleryReportState = { error: null };

/**
 * Denúncia de foto. Com `options`, o membro escolhe a foto pelo número (álbum
 * da Galeria); com `mediaId`, a denúncia é de uma foto específica.
 */
export function ReportMediaForm({
  revalidate,
  mediaId,
  options,
}: {
  revalidate: string;
  mediaId?: string;
  options?: { id: string; label: string }[];
}) {
  const [state, formAction, pending] = useActionState(
    reportGalleryMediaAction.bind(null, mediaId ?? '', revalidate),
    INITIAL,
  );

  if (state.done) {
    return (
      <p className="text-muted text-xs">
        Denúncia enviada. A foto saiu de circulação até a Administração analisar.
      </p>
    );
  }

  return (
    <details className="text-xs">
      <summary className="text-muted hover:text-primary cursor-pointer">
        {options ? 'Denunciar uma foto deste álbum' : 'Denunciar'}
      </summary>
      <form action={formAction} className="mt-2 flex flex-col gap-2">
        {options && (
          <Select name="mediaId" defaultValue="" required aria-label="Foto a denunciar">
            <option value="" disabled>
              Escolha a foto
            </option>
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.label}
              </option>
            ))}
          </Select>
        )}
        <Input
          name="motivo"
          required
          minLength={5}
          maxLength={500}
          placeholder="Motivo (ex.: me sinto constrangido)"
          aria-label="Motivo da denúncia"
        />
        <Button type="submit" size="sm" variant="outline" disabled={pending}>
          Enviar denúncia
        </Button>
        {state.error && <p className="text-red-600">{state.error}</p>}
      </form>
    </details>
  );
}

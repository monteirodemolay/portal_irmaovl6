'use client';

import { useState, useTransition } from 'react';
import { Button, Input, Select } from '@vl6/ui';
import { moderateArchiveContributionAction } from '../actions/archive-contribution-actions';

export interface ModerateEventOption {
  id: string;
  label: string;
}

/**
 * Curadoria de uma contribuição: aprovar (publica no álbum quando a foto é
 * de um evento), rejeitar com motivo e, quando a foto veio de outro
 * evento/sessão, corrigir o vínculo antes de aprovar.
 */
export function ModerateContributionButtons({
  contributionId,
  eventId,
  eventOptions = [],
}: {
  contributionId: string;
  eventId?: string | null;
  eventOptions?: ModerateEventOption[];
}) {
  const [isPending, startTransition] = useTransition();
  const [rejecting, setRejecting] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [selectedEventId, setSelectedEventId] = useState(eventId ?? '');

  if (rejecting) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={motivo}
          onChange={(event) => setMotivo(event.target.value)}
          placeholder="Motivo da rejeição"
          className="h-9 w-56 text-sm"
        />
        <Button
          variant="destructive"
          size="sm"
          disabled={isPending || motivo.trim().length === 0}
          onClick={() =>
            startTransition(async () => {
              await moderateArchiveContributionAction(
                contributionId,
                false,
                motivo.trim(),
                selectedEventId || null,
              );
              setRejecting(false);
            })
          }
        >
          Confirmar rejeição
        </Button>
        <Button variant="ghost" size="sm" disabled={isPending} onClick={() => setRejecting(false)}>
          Cancelar
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {eventOptions.length > 0 && (
        <label className="flex flex-col gap-1 text-xs">
          <span className="text-muted font-medium">Evento desta foto</span>
          <Select
            value={selectedEventId}
            onChange={(event) => setSelectedEventId(event.target.value)}
            className="h-9 text-sm"
            aria-label="Evento desta foto"
          >
            <option value="">Sem evento (só Acervo)</option>
            {eventOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </Select>
        </label>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="accent"
          size="sm"
          disabled={isPending}
          onClick={() =>
            startTransition(() =>
              moderateArchiveContributionAction(
                contributionId,
                true,
                null,
                selectedEventId || null,
              ),
            )
          }
        >
          {selectedEventId ? 'Aprovar e publicar no álbum' : 'Aprovar'}
        </Button>
        <Button
          variant="destructive"
          size="sm"
          disabled={isPending}
          onClick={() => setRejecting(true)}
        >
          Rejeitar
        </Button>
      </div>
    </div>
  );
}

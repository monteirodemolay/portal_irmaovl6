'use client';

import { useEffect, useState } from 'react';
import { eventLocationMapUrl } from '@vl6/shared';
import { getEventLocationAddressAction } from '../actions/event-location-actions';

/**
 * "Abrir no mapa" ao lado do local do evento, só quando o local tem
 * endereço na lista de Locais dos eventos.
 */
export function EventMapLink({
  local,
  endereco: enderecoInicial,
  className = 'text-xs font-semibold underline underline-offset-2',
}: {
  local: string;
  /** Já conhecido no servidor; sem ele, o endereço é buscado uma vez. */
  endereco?: string | null;
  className?: string;
}) {
  const [endereco, setEndereco] = useState<string | null>(enderecoInicial ?? null);

  useEffect(() => {
    if (enderecoInicial !== undefined || !local?.trim()) return;
    let ativo = true;
    getEventLocationAddressAction(local)
      .then((value) => {
        if (ativo) setEndereco(value);
      })
      .catch(() => undefined);
    return () => {
      ativo = false;
    };
  }, [local, enderecoInicial]);

  if (!endereco) return null;
  return (
    <a
      href={eventLocationMapUrl(endereco)}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      title={endereco}
    >
      Abrir no mapa
    </a>
  );
}

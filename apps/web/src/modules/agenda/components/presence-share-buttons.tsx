'use client';

import { useState } from 'react';
import { Button } from '@vl6/ui';

/**
 * Botões da Gestão para levar a confirmação de presença ao grupo de
 * WhatsApp: o convite com o link e a lista atualizada de quem confirmou.
 * Só copia o texto; quem cola e envia no grupo é a Administração.
 */
export function PresenceShareButtons({
  convite,
  lista,
  link,
}: {
  convite: string;
  lista: string;
  link: string;
}) {
  const [copiado, setCopiado] = useState<'convite' | 'lista' | 'link' | null>(null);

  async function copiar(qual: 'convite' | 'lista' | 'link', texto: string) {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(qual);
    } catch {
      setCopiado(null);
      window.prompt('Copie o texto abaixo:', texto);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="accent" size="sm" onClick={() => copiar('convite', convite)}>
          {copiado === 'convite' ? 'Convite copiado' : 'Copiar convite para o WhatsApp'}
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => copiar('lista', lista)}>
          {copiado === 'lista' ? 'Lista copiada' : 'Copiar lista atualizada'}
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => copiar('link', link)}>
          {copiado === 'link' ? 'Link copiado' : 'Copiar só o link'}
        </Button>
      </div>
      <p className="text-muted break-all text-xs">Link de confirmação: {link}</p>
    </div>
  );
}

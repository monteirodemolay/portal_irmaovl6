'use client';

import { useEffect, useRef, useState } from 'react';
import { iniciaisDoNome } from '../lib/comissoes-publicas';
import { fotoEmTamanhoDeTela, type FotoAjuste } from '../lib/foto-em-tamanho-de-tela';

/**
 * Retrato do Irmão nas páginas abertas (desenho aprovado por Luís em
 * 31/12/2026): a foto do perfil ou, sem foto ou com arquivo que não abre,
 * as iniciais no mesmo quadro. Nunca imagem quebrada nem brasão no lugar
 * do rosto. O erro pode vir antes da hidratação, por isso a conferência
 * da imagem já carregada sem largura.
 */
export function FotoPublica({
  nome,
  fotoUrl,
  ajuste = null,
  className = 'vl6-foto',
  largura = 360,
  prioridade = false,
}: {
  nome: string;
  fotoUrl: string | null;
  ajuste?: FotoAjuste | null;
  className?: string;
  largura?: number;
  prioridade?: boolean;
}) {
  const src = fotoUrl ? fotoEmTamanhoDeTela(fotoUrl, largura) : null;
  const [falhou, setFalhou] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const img = ref.current;
    setFalhou(Boolean(img && img.complete && img.naturalWidth === 0));
  }, [src]);

  if (!src || falhou) {
    return (
      <span className={`${className} vl6-foto-iniciais`} aria-hidden="true">
        {iniciaisDoNome(nome)}
      </span>
    );
  }
  return (
    <span className={className}>
      <img
        ref={ref}
        src={src}
        alt={`Foto de ${nome}`}
        loading={prioridade ? 'eager' : 'lazy'}
        onError={() => setFalhou(true)}
        style={
          ajuste
            ? {
                objectPosition: `${ajuste.x}% ${ajuste.y}%`,
                transform: ajuste.zoom > 1 ? `scale(${ajuste.zoom})` : undefined,
              }
            : undefined
        }
      />
    </span>
  );
}

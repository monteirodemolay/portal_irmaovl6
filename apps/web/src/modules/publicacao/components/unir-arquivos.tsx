'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { gestaoUi as ui } from '@/components/gestao-ui';
import { mergeArchiveItemsAction } from '@/modules/archive/actions/publish-hub-actions';

export interface GrupoRepetido {
  /** Álbum que fica; recebe os arquivos dos outros. */
  principal: { id: string; titulo: string };
  repetidos: Array<{ id: string; titulo: string }>;
}

/** Junta álbuns do mesmo tipo e do mesmo dia num só, sem perder arquivos. */
export function UnirArquivos({ grupos }: { grupos: GrupoRepetido[] }) {
  const router = useRouter();
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [unindo, iniciar] = useTransition();
  if (grupos.length === 0 && !mensagem)
    return <p className={`${ui.texto} m-0 mt-3`}>Não há arquivos repetidos neste dia.</p>;
  return (
    <div className="mt-3 flex flex-col gap-3">
      {grupos.map((grupo) => (
        <div key={grupo.principal.id} className="rounded-2xl border border-[#e7dfca] p-4">
          <p className="m-0 font-extrabold text-[#0b1f3a]">{grupo.principal.titulo}</p>
          <p className="m-0 mt-1 text-sm text-[#43536b]">
            Recebe os arquivos de: {grupo.repetidos.map((item) => item.titulo).join(', ')}. Os
            repetidos vão para a Lixeira.
          </p>
          <button
            type="button"
            disabled={unindo}
            className={`${ui.secundario} mt-3 disabled:opacity-60`}
            onClick={() =>
              iniciar(async () => {
                const r = await mergeArchiveItemsAction(
                  grupo.principal.id,
                  grupo.repetidos.map((item) => item.id),
                ).catch(() => ({ ok: false, error: 'Não foi possível unir.', itensMesclados: 0 }));
                setMensagem(r.ok ? 'Arquivos unidos.' : (r.error ?? 'Não foi possível unir.'));
                router.refresh();
              })
            }
          >
            {unindo ? 'Unindo…' : `Unir ${grupo.repetidos.length + 1} em um só`}
          </button>
        </div>
      ))}
      {mensagem ? (
        <p role="status" className="m-0 text-sm font-bold text-[#0b1f3a]">
          {mensagem}
        </p>
      ) : null}
    </div>
  );
}

'use client';

import { useActionState } from 'react';
import { salvarCunhadaAction, type CunhadaActionState } from '../actions/cunhada-actions';

const VAZIO: CunhadaActionState = { error: null };

/**
 * Foto da cunhada posta pela Gestão no perfil do Irmão (30/12/2026). A foto
 * mora em Família e Legado, no mesmo registro que o Irmão usa no Meu perfil;
 * a visibilidade continua a que ele escolheu.
 */
export function CunhadaFotoCard({
  memberId,
  nome,
  fotoUrl,
  visivel,
}: {
  memberId: string;
  nome: string | null;
  fotoUrl: string | null;
  visivel: boolean;
}) {
  const [estado, enviar, enviando] = useActionState(salvarCunhadaAction, VAZIO);
  if (!nome) return null;
  return (
    <form
      action={enviar}
      className="grid min-w-0 gap-3 rounded-2xl border border-[#e4dcc6] bg-white p-4"
    >
      <input type="hidden" name="alvoMemberId" value={memberId} />
      <input type="hidden" name="conjugeNome" value={nome} />
      {visivel ? <input type="hidden" name="mostrarCunhadaIrmaos" value="on" /> : null}
      <div className="flex min-w-0 items-center gap-3">
        {fotoUrl ? (
          <img
            src={fotoUrl}
            alt={`Foto de ${nome}`}
            referrerPolicy="no-referrer"
            className="h-16 w-16 shrink-0 rounded-full border-2 border-[#c9a227] object-cover"
          />
        ) : (
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-[#c9a227] text-xs font-bold text-[#8a6d12]">
            Sem foto
          </span>
        )}
        <label className="grid min-w-0 flex-1 gap-1 text-sm font-bold text-[#0b1f3a]">
          Foto da cunhada {nome}
          <input
            name="fotoCunhada"
            type="file"
            required
            accept="image/jpeg,image/png,image/webp"
            className="min-h-11 w-full min-w-0 rounded-xl border border-[#d8cfb4] bg-white px-3 py-2 text-[15px] font-normal text-[#24344d]"
          />
        </label>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={enviando}
          className="min-h-11 rounded-full bg-[#0b1f3a] px-5 py-2 text-sm font-extrabold text-[#f3d98b]"
        >
          {enviando ? 'Salvando…' : 'Guardar foto'}
        </button>
        <span className="text-[13px] text-[#687386]">
          {visivel ? 'Os Irmãos veem no perfil.' : 'Só o Irmão e a Gestão veem.'}
        </span>
        {(estado.error ?? estado.success) ? (
          <span className="text-sm font-bold text-[#43536b]">{estado.error ?? estado.success}</span>
        ) : null}
      </div>
    </form>
  );
}

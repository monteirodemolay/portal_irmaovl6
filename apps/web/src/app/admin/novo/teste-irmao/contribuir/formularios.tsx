'use client';

import { useActionState, useEffect, useState, useTransition } from 'react';
import { useFormStatus } from 'react-dom';
import {
  submitArchiveContributionAction,
  type ArchiveContributionActionState,
} from '@/modules/archive/actions/archive-contribution-actions';
import {
  apagarContribuicaoAction,
  editarLegendaContribuicaoAction,
  type MinhaContribuicaoState,
} from '@/modules/archive/actions/minhas-contribuicoes-actions';
import { linkAcao, linkPrimario } from '../etapa2-ui';

const VAZIO: ArchiveContributionActionState = { error: null, ok: false };
const MAX_FOTOS = 20;

/**
 * Envio do Irmão para uma sessão ou evento. Sem moderação: as fotos vão
 * direto para o álbum do evento no Portal do Irmão (nunca no Site
 * público), e o próprio Irmão pode corrigir a legenda ou apagar depois.
 */
export function EnviarFotos({ eventId }: { eventId: string }) {
  const [tentativa, setTentativa] = useState(0);
  return <Envio key={tentativa} eventId={eventId} recomecar={() => setTentativa((n) => n + 1)} />;
}

function Envio({ eventId, recomecar }: { eventId: string; recomecar: () => void }) {
  const [state, action] = useActionState(submitArchiveContributionAction, VAZIO);
  const [previas, setPrevias] = useState<string[]>([]);

  useEffect(() => () => previas.forEach((url) => URL.revokeObjectURL(url)), [previas]);

  if (state.ok) {
    return (
      <div className="mt-4 rounded-2xl bg-[#eef6ee] p-4 text-[15px] leading-relaxed text-[#1f4d2b]">
        <p className="m-0 font-extrabold">Pronto, Irmão. Já está no álbum do Portal.</p>
        <p className="m-0 mt-1">
          Você pode corrigir a legenda ou apagar a qualquer momento em “Minhas contribuições”, aqui
          embaixo.
        </p>
        <button type="button" onClick={recomecar} className={`${linkAcao} mt-3`}>
          Enviar mais
        </button>
      </div>
    );
  }

  return (
    <form action={action} className="mt-4 grid min-w-0 gap-3">
      <input type="hidden" name="eventId" value={eventId} />
      <input type="hidden" name="tipo" value="fotografia" />
      <input type="hidden" name="titulo" value="Foto do evento" />
      <label className="grid gap-1 text-sm font-extrabold text-[#0b1f3a]">
        Fotos ou vídeos curtos do seu celular
        <input
          name="arquivos"
          type="file"
          accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
          multiple
          required
          className="min-h-11 w-full min-w-0 rounded-2xl border border-[#d8c98f] bg-white px-3 py-2 text-sm font-normal"
          onChange={(e) => {
            const arquivos = [...(e.target.files ?? [])].slice(0, MAX_FOTOS);
            setPrevias(
              arquivos
                .filter((f) => f.type.startsWith('image/'))
                .map((f) => URL.createObjectURL(f)),
            );
          }}
        />
        <span className="text-xs font-normal text-[#6b7a90]">
          Até {MAX_FOTOS} de uma vez, cada uma com até 10 MB.
        </span>
      </label>
      {previas.length > 0 ? (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {previas.map((url, i) => (
            // Prévia local, antes do envio.
            <img
              key={url}
              src={url}
              alt={`Foto ${i + 1} escolhida`}
              className="aspect-square w-full rounded-xl object-cover"
            />
          ))}
        </div>
      ) : null}
      <label className="grid gap-1 text-sm font-extrabold text-[#0b1f3a]">
        Legenda, opcional
        <textarea
          name="descricao"
          rows={2}
          maxLength={4000}
          placeholder="Ex.: entrega do diploma ao Ir. Fulano"
          className="w-full min-w-0 rounded-2xl border border-[#d8c98f] bg-white px-3 py-2 text-[15px] font-normal"
        />
      </label>
      {state.error ? <p className="m-0 text-sm font-bold text-[#a3302a]">{state.error}</p> : null}
      <BotaoEnviar />
    </form>
  );
}

function BotaoEnviar() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`${linkPrimario} w-fit`}>
      {pending ? 'Enviando…' : 'Enviar para o álbum'}
    </button>
  );
}

const VAZIO_LEGENDA: MinhaContribuicaoState = { error: null, ok: false };

export function MinhaContribuicao({ id, legenda }: { id: string; legenda: string }) {
  const [state, action] = useActionState(
    editarLegendaContribuicaoAction.bind(null, id),
    VAZIO_LEGENDA,
  );
  const [apagando, iniciar] = useTransition();
  const [erro, setErro] = useState<string | null>(null);

  return (
    <div className="mt-2 grid gap-2">
      <form action={action} className="flex min-w-0 flex-wrap gap-2">
        <input
          name="legenda"
          defaultValue={legenda}
          maxLength={4000}
          aria-label="Legenda"
          className="min-h-10 min-w-0 flex-1 rounded-full border border-[#d8c98f] bg-white px-3 text-sm"
        />
        <BotaoLegenda />
      </form>
      {state.ok ? <p className="m-0 text-xs font-bold text-[#1f4d2b]">Legenda salva.</p> : null}
      {state.error || erro ? (
        <p className="m-0 text-xs font-bold text-[#a3302a]">{state.error ?? erro}</p>
      ) : null}
      <button
        type="button"
        disabled={apagando}
        className="w-fit text-sm font-extrabold text-[#a3302a] underline underline-offset-2"
        onClick={() => {
          if (!window.confirm('Apagar esta contribuição? Ela sai do álbum do Portal.')) return;
          iniciar(async () => {
            try {
              await apagarContribuicaoAction(id);
            } catch {
              setErro('Não foi possível apagar agora. Tente de novo em instantes.');
            }
          });
        }}
      >
        {apagando ? 'Apagando…' : 'Apagar'}
      </button>
    </div>
  );
}

function BotaoLegenda() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={linkAcao}>
      {pending ? 'Salvando…' : 'Salvar legenda'}
    </button>
  );
}

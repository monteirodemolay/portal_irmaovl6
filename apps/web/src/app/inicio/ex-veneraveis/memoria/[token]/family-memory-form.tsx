'use client';

import { useActionState, useState } from 'react';
import type { PublicBiographyActionState } from '@/modules/public-biography/actions/public-biography-actions';

interface Valores {
  autorNome: string;
  parentesco: string;
  texto: string;
  frase: string;
  nomesFamiliares: string;
  mostrarNomes: boolean;
}

const campo =
  'w-full min-w-0 rounded-xl border border-[#d8c9a3] bg-white px-4 py-3 text-base text-[#13234f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a24a]';
const rotulo = 'mb-1 block text-[15px] font-bold text-[#13234f]';

export function FamilyMemoryForm({
  action,
  valores,
  jaEnviado,
}: {
  action: (
    state: PublicBiographyActionState,
    formData: FormData,
  ) => Promise<PublicBiographyActionState>;
  valores: Valores;
  jaEnviado: boolean;
}) {
  const [state, formAction, pending] = useActionState<PublicBiographyActionState, FormData>(
    action,
    {
      error: null,
    },
  );
  const [texto, setTexto] = useState(valores.texto);

  return (
    <form action={formAction} className="vl6-card grid gap-5 p-6 sm:p-8">
      {jaEnviado ? (
        <p className="m-0 rounded-xl bg-[#fff8e6] p-4 text-[15px]">
          Recebemos um texto por este link. Você pode corrigir e enviar de novo enquanto a Loja não
          aprovar.
        </p>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="autorNome" className={rotulo}>
            Seu nome
          </label>
          <input
            id="autorNome"
            name="autorNome"
            required
            maxLength={200}
            defaultValue={valores.autorNome}
            className={`${campo} min-h-12`}
            autoComplete="name"
          />
        </div>
        <div>
          <label htmlFor="parentesco" className={rotulo}>
            Parentesco
          </label>
          <input
            id="parentesco"
            name="parentesco"
            required
            maxLength={200}
            defaultValue={valores.parentesco}
            placeholder="Ex.: Filha"
            className={`${campo} min-h-12`}
          />
        </div>
      </div>
      <div>
        <label htmlFor="texto" className={rotulo}>
          Biografia
        </label>
        <textarea
          id="texto"
          name="texto"
          required
          rows={9}
          maxLength={5000}
          value={texto}
          onChange={(event) => setTexto(event.target.value)}
          placeholder="Onde nasceu, o trabalho, a família, o que fez pela cidade e pela Loja, como era no dia a dia."
          className={campo}
        />
        <p className="m-0 mt-1 text-right text-xs text-[#6b6656]">{texto.length} de 5000</p>
      </div>
      <div>
        <label htmlFor="frase" className={rotulo}>
          Uma frase que ele dizia (opcional)
        </label>
        <input
          id="frase"
          name="frase"
          maxLength={200}
          defaultValue={valores.frase}
          className={`${campo} min-h-12`}
        />
      </div>
      <div>
        <label htmlFor="nomesFamiliares" className={rotulo}>
          Nomes de familiares (opcional)
        </label>
        <input
          id="nomesFamiliares"
          name="nomesFamiliares"
          maxLength={400}
          defaultValue={valores.nomesFamiliares}
          placeholder="Ex.: Maria Helena e Carlos, filhos"
          className={`${campo} min-h-12`}
        />
        <label className="mt-3 flex min-h-11 items-center gap-3 text-[15px]">
          <input
            type="checkbox"
            name="mostrarNomes"
            defaultChecked={valores.mostrarNomes}
            className="h-6 w-6 accent-[#13234f]"
          />
          Pode mostrar esses nomes no site
        </label>
      </div>
      <p className="m-0 text-sm text-[#6b6656]">
        Fotos e documentos podem ser mandados pelo WhatsApp da Loja, junto com este link.
      </p>
      <div>
        <button type="submit" className="vl6-btn" disabled={pending}>
          {pending ? 'Enviando…' : 'Enviar para a Loja'}
        </button>
      </div>
      {state.error ? <p className="m-0 font-bold text-red-700">{state.error}</p> : null}
      {state.success ? <p className="m-0 font-bold text-[#2f6b3a]">{state.success}</p> : null}
    </form>
  );
}

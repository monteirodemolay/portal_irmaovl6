'use client';

import { useState, type ReactNode } from 'react';

export interface OpcaoDeAviso {
  chave: string;
  titulo: string;
  texto: string;
  formulario: ReactNode;
}

/**
 * "Quem vai receber?": cada resposta mostra só os campos daquele aviso. Os
 * formulários continuam montados, para não perder o que já foi digitado ao
 * trocar de opção.
 */
export function EscolhaDoAviso({ opcoes, inicial }: { opcoes: OpcaoDeAviso[]; inicial: string }) {
  const [escolhida, setEscolhida] = useState(inicial);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="vl6-section-title mb-3 p-0">Quem vai receber?</legend>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-3">
          {opcoes.map((opcao) => (
            <label
              key={opcao.chave}
              className="block min-w-0 cursor-pointer rounded-2xl border border-[#e7dfca] bg-white px-4 py-3 text-[#0b1f3a] hover:border-[#c9a24a] has-[:checked]:border-[#0b1f3a] has-[:checked]:bg-[#0b1f3a] has-[:checked]:text-white has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#b58a2a]"
            >
              <input
                type="radio"
                name="para"
                value={opcao.chave}
                checked={escolhida === opcao.chave}
                onChange={() => setEscolhida(opcao.chave)}
                className="sr-only"
              />
              <span className="block text-base font-extrabold">{opcao.titulo}</span>
              <span className="mt-0.5 block text-sm opacity-80">{opcao.texto}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {opcoes.map((opcao) => (
        <div key={opcao.chave} hidden={escolhida !== opcao.chave}>
          {opcao.formulario}
        </div>
      ))}
    </div>
  );
}

'use client';

import { useState } from 'react';

export interface IrmaoComPagina {
  slug: string;
  nome: string;
}

const linha =
  'flex min-h-11 cursor-pointer items-start gap-3 py-1.5 text-[15px] font-normal text-[#0b1f3a]';

/**
 * Pergunta única ao publicar notícia (Luís, 31/12/2026): a maioria fica só
 * em Notícias. A lista traz quem tem página de Venerável no Site.
 */
export function PerguntaBiografia({
  valor,
  irmaos,
}: {
  valor: string | null | undefined;
  irmaos: IrmaoComPagina[];
}) {
  const [escolha, setEscolha] = useState(!valor ? 'nao' : valor === 'gestao' ? 'gestao' : 'irmao');
  const opcoes = [
    { id: 'nao', titulo: 'Não', detalhe: 'Fica só em Notícias.' },
    { id: 'gestao', titulo: 'É um marco da Gestão', detalhe: 'Vai para a página do Venerável.' },
    {
      id: 'irmao',
      titulo: 'Faz parte da história de um Irmão',
      detalhe: 'Homenagem, título ou obra dele. De Irmão vivo, só aparece se ele autorizou.',
    },
  ];
  return (
    <fieldset className="m-0 min-w-0 rounded-2xl border border-[#e7dfca] bg-white p-4">
      <legend className="px-1 text-sm font-bold text-[#0b1f3a]">Entra em alguma biografia?</legend>
      {opcoes.map((opcao) => (
        <label key={opcao.id} className={linha}>
          <input
            type="radio"
            name="biografia"
            value={opcao.id}
            checked={escolha === opcao.id}
            onChange={() => setEscolha(opcao.id)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-[#0b1f3a]"
          />
          <span>
            <strong className="block">{opcao.titulo}</strong>
            <span className="text-sm text-[#43536b]">{opcao.detalhe}</span>
          </span>
        </label>
      ))}
      {escolha === 'irmao' ? (
        <label className="mt-2 flex min-w-0 flex-col gap-1.5 text-sm font-bold text-[#0b1f3a]">
          Qual Irmão
          <select
            name="biografiaIrmao"
            required
            defaultValue={valor && valor !== 'gestao' ? valor : ''}
            className="min-h-12 w-full min-w-0 rounded-2xl border border-[#d8c98f] bg-white px-4 text-base font-normal"
          >
            <option value="">Escolha</option>
            {irmaos.map((irmao) => (
              <option key={irmao.slug} value={irmao.slug}>
                {irmao.nome}
              </option>
            ))}
          </select>
        </label>
      ) : null}
    </fieldset>
  );
}

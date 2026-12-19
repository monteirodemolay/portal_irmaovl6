'use client';

import { useState } from 'react';
import { ajuda, campo, rotulo } from './ui';

const OUTRO = '__outro__';

/**
 * Lista rolante com a opção "Outro": se o valor não estiver na lista, o
 * Irmão escolhe "Outro" e digita. O valor novo entra na lista depois.
 */
export function SeletorOutro({
  nome,
  label,
  opcoes,
  valor,
  vazio = 'Escolha',
  dica,
  obrigatorio,
}: {
  nome: string;
  label: string;
  opcoes: readonly string[];
  valor?: string | null;
  vazio?: string;
  dica?: string;
  obrigatorio?: boolean;
}) {
  const inicial = valor ?? '';
  const [outro, setOutro] = useState(inicial !== '' && !opcoes.includes(inicial));
  const [atual, setAtual] = useState(inicial);

  return (
    <label className={rotulo}>
      {label}
      {outro ? (
        <>
          <input
            name={nome}
            value={atual}
            onChange={(e) => setAtual(e.target.value)}
            className={campo}
            placeholder="Digite e ela entra na lista"
            required={obrigatorio}
            autoFocus={atual === ''}
          />
          <button
            type="button"
            onClick={() => {
              setOutro(false);
              setAtual('');
            }}
            className="justify-self-start text-xs font-bold text-[#8a6a1f] underline"
          >
            Voltar para a lista
          </button>
        </>
      ) : (
        <select
          name={nome}
          value={atual}
          onChange={(e) => {
            if (e.target.value === OUTRO) {
              setOutro(true);
              setAtual('');
            } else setAtual(e.target.value);
          }}
          className={campo}
          required={obrigatorio}
        >
          <option value="">{vazio}</option>
          {opcoes.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
          <option value={OUTRO}>Outro (cadastrar)</option>
        </select>
      )}
      {dica && <span className={ajuda}>{dica}</span>}
    </label>
  );
}

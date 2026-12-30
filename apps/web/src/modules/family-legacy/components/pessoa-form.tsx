'use client';

import { useActionState, useState } from 'react';
import { salvarPessoaAction, type PessoaActionState } from '../actions/pessoa-actions';
import { botaoCheio, caixa, campo, duasColunas, rotuloCampo } from './campos';

const VAZIO: PessoaActionState = { error: null };

export interface PessoaFormDados {
  id: string;
  nomeCompleto: string;
  fotoUrl: string | null;
  dataNascimento: string;
  dataFalecimento: string;
  falecido: boolean;
  cidade: string;
  sexo: string;
  biografia: string;
  menorDeIdade: boolean;
  mostrar: boolean;
}

export function PessoaForm({ dados }: { dados: PessoaFormDados }) {
  const [estado, enviar, enviando] = useActionState(salvarPessoaAction, VAZIO);
  const [previa, setPrevia] = useState<string | null>(null);
  const [falecido, setFalecido] = useState(dados.falecido);
  const foto = previa ?? dados.fotoUrl;
  return (
    <form
      action={enviar}
      className="grid min-w-0 gap-4 rounded-2xl border border-[#e4dcc6] bg-white p-4"
    >
      <input type="hidden" name="personId" value={dados.id} />
      <div className="flex min-w-0 flex-wrap items-center gap-4">
        {foto ? (
          <img
            src={foto}
            alt=""
            referrerPolicy="no-referrer"
            className="h-24 w-24 shrink-0 rounded-full border-2 border-[#c9a227] object-cover"
          />
        ) : (
          <span className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-[#c9a227] text-sm font-bold text-[#8a6d12]">
            Sem foto
          </span>
        )}
        <label className={`${rotuloCampo} min-w-[200px] flex-1`}>
          {dados.fotoUrl ? 'Trocar a foto' : 'Colocar foto'}
          <input
            name="foto"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className={campo}
            onChange={(e) => {
              const f = e.target.files?.[0];
              setPrevia(f ? URL.createObjectURL(f) : null);
            }}
          />
          <span className="text-xs font-normal text-[#687386]">JPG, PNG ou WEBP, até 5 MB.</span>
        </label>
      </div>
      <div className={duasColunas}>
        <label className={rotuloCampo}>
          Nome completo
          <input name="nomeCompleto" required defaultValue={dados.nomeCompleto} className={campo} />
        </label>
        <label className={rotuloCampo}>
          Sexo
          <select name="sexo" defaultValue={dados.sexo} className={campo}>
            <option value="">Não informado</option>
            <option value="feminino">Feminino</option>
            <option value="masculino">Masculino</option>
          </select>
        </label>
        <label className={rotuloCampo}>
          Nascimento
          <input
            name="dataNascimento"
            type="date"
            defaultValue={dados.dataNascimento}
            className={campo}
          />
        </label>
        <label className={rotuloCampo}>
          Cidade
          <input name="cidade" defaultValue={dados.cidade} className={campo} />
        </label>
        <label className={caixa}>
          <input
            type="checkbox"
            name="falecido"
            checked={falecido}
            onChange={(e) => setFalecido(e.target.checked)}
            className="h-5 w-5"
          />
          Já faleceu
        </label>
        {falecido ? (
          <label className={rotuloCampo}>
            Falecimento, se souber
            <input
              name="dataFalecimento"
              type="date"
              defaultValue={dados.dataFalecimento}
              className={campo}
            />
          </label>
        ) : null}
      </div>
      <label className={rotuloCampo}>
        Quem é, em poucas palavras
        <textarea name="biografia" rows={3} defaultValue={dados.biografia} className={campo} />
      </label>
      <label className={caixa}>
        <input
          type="checkbox"
          name="menorDeIdade"
          defaultChecked={dados.menorDeIdade}
          className="h-5 w-5"
        />
        É menor de idade (fica só para a família e a Gestão)
      </label>
      <label className={caixa}>
        <input type="checkbox" name="mostrar" defaultChecked={dados.mostrar} className="h-5 w-5" />
        Mostrar aos Irmãos, com a foto
      </label>
      <p className="m-0 text-[13px] text-[#687386]">
        Ao salvar, você declara que tem autorização da pessoa ou da família para guardar estes dados
        e a foto.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={enviando} className={botaoCheio}>
          {enviando ? 'Salvando…' : 'Salvar'}
        </button>
        {(estado.error ?? estado.success) ? (
          <span className="text-sm font-bold text-[#43536b]">{estado.error ?? estado.success}</span>
        ) : null}
      </div>
    </form>
  );
}

'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { FRATERNAL_AFFILIATION_KINDS, FRATERNAL_AFFILIATION_LABELS } from '@vl6/shared';
import {
  excluirVinculoParamaconicoAction,
  salvarCargosAction,
  salvarVinculoParamaconicoAction,
  type PessoaActionState,
} from '../actions/pessoa-actions';
import { botaoCheio, caixa, campo, duasColunas, rotuloCampo } from './campos';

const VAZIO: PessoaActionState = { error: null };

export interface ParamaconicasEditorDados {
  personKind: 'member' | 'familyPerson';
  personId: string;
  entidades: { id: string; nome: string }[];
  registros: { id: string; titulo: string; cargos: string; privado: boolean }[];
}

function Excluir({ id, titulo }: { id: string; titulo: string }) {
  const [estado, enviar, enviando] = useActionState(excluirVinculoParamaconicoAction, VAZIO);
  return (
    <form
      action={enviar}
      onSubmit={(e) => {
        if (!window.confirm(`Excluir o vínculo com ${titulo}?`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="registroId" value={id} />
      <button
        type="submit"
        disabled={enviando}
        className="min-h-9 text-sm font-extrabold text-[#9b2c2c] underline underline-offset-4"
      >
        {enviando ? 'Aguarde…' : 'Excluir'}
      </button>
      {estado.error ? <span className="ml-2 text-xs">{estado.error}</span> : null}
    </form>
  );
}

/** Um vínculo já guardado, com os cargos editáveis na própria linha. */
function Registro({ registro }: { registro: ParamaconicasEditorDados['registros'][number] }) {
  const [estado, enviar, enviando] = useActionState(salvarCargosAction, VAZIO);
  return (
    <li className="grid min-w-0 gap-2 border-b border-[#eee6d3] py-3 text-[15px] text-[#24344d]">
      <div className="flex min-w-0 items-center justify-between gap-3">
        <strong className="min-w-0 text-[#0b1f3a] [overflow-wrap:anywhere]">
          {registro.titulo}
        </strong>
        <Excluir id={registro.id} titulo={registro.titulo} />
      </div>
      <form action={enviar} className="flex min-w-0 flex-wrap items-end gap-2">
        <input type="hidden" name="registroId" value={registro.id} />
        <label className={`${rotuloCampo} min-w-[200px] flex-1`}>
          Cargos, separados por vírgula
          <input name="cargos" defaultValue={registro.cargos} className={campo} />
        </label>
        <button type="submit" disabled={enviando} className={botaoCheio}>
          {enviando ? 'Salvando…' : 'Salvar'}
        </button>
      </form>
      {(estado.error ??
      estado.success ??
      (registro.privado ? 'Não mostrado aos Irmãos.' : null)) ? (
        <span className="text-[13px] font-bold text-[#43536b]">
          {estado.error ?? estado.success ?? 'Não mostrado aos Irmãos.'}
        </span>
      ) : null}
    </li>
  );
}

/** Capítulo, Bethel, Fraternidade: onde a pessoa participou e os cargos que teve. */
export function ParamaconicasEditor({ dados }: { dados: ParamaconicasEditorDados }) {
  const [estado, enviar, enviando] = useActionState(salvarVinculoParamaconicoAction, VAZIO);
  const [entidade, setEntidade] = useState(dados.entidades.length > 0 ? '' : 'outra');
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (estado.success) {
      formRef.current?.reset();
      setEntidade(dados.entidades.length > 0 ? '' : 'outra');
    }
  }, [estado, dados.entidades.length]);
  return (
    <div className="grid min-w-0 gap-4 rounded-2xl border border-[#e4dcc6] bg-white p-4">
      {dados.registros.length > 0 ? (
        <ul className="m-0 grid list-none p-0">
          {dados.registros.map((r) => (
            <Registro key={r.id} registro={r} />
          ))}
        </ul>
      ) : null}
      <form ref={formRef} action={enviar} className="grid min-w-0 gap-4">
        <input type="hidden" name="personKind" value={dados.personKind} />
        <input type="hidden" name="personId" value={dados.personId} />
        <div className={duasColunas}>
          <label className={rotuloCampo}>
            Onde participa ou participou
            <select
              name="entidadeId"
              value={entidade}
              required
              onChange={(e) => setEntidade(e.target.value)}
              className={campo}
            >
              <option value="">Escolha</option>
              {dados.entidades.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nome}
                </option>
              ))}
              <option value="outra">Outra unidade (escrever)</option>
            </select>
          </label>
          {entidade !== 'outra' ? null : (
            <>
              <label className={rotuloCampo}>
                Ordem
                <select name="ordem" defaultValue="demolay" className={campo}>
                  {FRATERNAL_AFFILIATION_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {FRATERNAL_AFFILIATION_LABELS[k]}
                    </option>
                  ))}
                </select>
              </label>
              <label className={rotuloCampo}>
                Nome do Capítulo, Bethel ou unidade
                <input name="unidadeNome" className={campo} />
              </label>
              <label className={rotuloCampo}>
                Número
                <input name="unidadeNumero" className={campo} />
              </label>
              <label className={rotuloCampo}>
                Cidade
                <input name="cidade" className={campo} />
              </label>
            </>
          )}
          <label className={rotuloCampo}>
            Cargos que exerceu
            <input
              name="cargos"
              placeholder="Separe por vírgula. Ex.: Mestre Conselheiro, Escrivão"
              className={campo}
            />
          </label>
          <label className={rotuloCampo}>
            Data de ingresso, se souber
            <input name="dataIniciacao" type="date" className={campo} />
          </label>
        </div>
        <label className={caixa}>
          <input type="checkbox" name="mostrar" defaultChecked className="h-5 w-5" />
          Mostrar aos Irmãos
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={enviando} className={botaoCheio}>
            {enviando ? 'Salvando…' : 'Acrescentar vínculo'}
          </button>
          {(estado.error ?? estado.success) ? (
            <span className="text-sm font-bold text-[#43536b]">
              {estado.error ?? estado.success}
            </span>
          ) : null}
        </div>
      </form>
    </div>
  );
}

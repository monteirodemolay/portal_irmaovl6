'use client';

import Link from '@/components/link';
import { useState } from 'react';
import {
  ACTIVITY_ROLES,
  ACTIVITY_ROLE_LABELS,
  LOCATION_KINDS,
  LOCATION_KIND_LABELS,
  type ActivityRole,
} from '@vl6/domain';
import { salvarAtividadeAction } from '../actions/business-actions';
import { CboInput } from './cbo-input';
import { FormBusiness } from './form-status';
import { ListEditor } from './list-editor';
import { PagePicker } from './page-picker';
import { UfCidade } from './uf-cidade';
import { ajuda, campo, grade2, rotulo } from './ui';

/**
 * "Adicionar atividade" em três perguntas (O que faz? Onde? Como?),
 * repetível. Serve ao Irmão e ao mutirão da Administração (escolhe o Irmão).
 */
export function ActivityForm({ irmaos }: { irmaos?: Array<{ id: string; nome: string }> }) {
  const [como, setComo] = useState<ActivityRole>('dono');
  const liberal = como === 'liberal';
  const comFuncao =
    como === 'empregado' || como === 'servidor' || como === 'professor' || como === 'voluntario';

  return (
    <FormBusiness action={salvarAtividadeAction} rotuloBotao="Salvar atividade" resetar>
      {irmaos && (
        <label className={rotulo}>
          Irmão
          <select
            name="memberId"
            required
            className={campo}
            defaultValue={irmaos.length === 1 ? irmaos[0]!.id : ''}
          >
            <option value="" disabled>
              Escolha na lista
            </option>
            {irmaos.map((i) => (
              <option key={i.id} value={i.id}>
                {i.nome}
              </option>
            ))}
          </select>
          <span className={ajuda}>
            Vale sem aceite do Irmão. Ele recebe aviso e pode editar ou remover.
          </span>
        </label>
      )}
      <p className="text-sm font-extrabold text-[#0b1f3a]">1. O que você faz?</p>
      <CboInput nome="ocupacao" nomeCbo="ocupacaoCbo" label="Ocupação nesta atividade" />

      <p className="text-sm font-extrabold text-[#0b1f3a]">2. Onde?</p>
      <PagePicker />
      <div className={grade2}>
        <UfCidade uf="GO" cidade="Rio Verde" />
      </div>

      <p className="text-sm font-extrabold text-[#0b1f3a]">3. Como?</p>
      <div className="grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-3">
        {ACTIVITY_ROLES.map((r) => (
          <label
            key={r}
            className={`flex min-h-11 cursor-pointer items-center justify-center rounded-2xl border px-2 text-center text-sm font-bold ${
              como === r
                ? 'border-[#0b1f3a] bg-[#0b1f3a] text-white'
                : 'border-[#d8c98f] bg-white text-[#0b1f3a]'
            }`}
          >
            <input
              type="radio"
              name="como"
              value={r}
              checked={como === r}
              onChange={() => setComo(r)}
              className="sr-only"
            />
            {ACTIVITY_ROLE_LABELS[r]}
          </label>
        ))}
      </div>

      {comFuncao && (
        <div className={grade2}>
          <label className={rotulo}>
            Cargo ou função
            <input name="funcao" className={campo} />
          </label>
          <label className={rotulo}>
            Setor
            <input name="setor" className={campo} />
          </label>
        </div>
      )}
      {como === 'servidor' && (
        <label className="flex min-h-11 items-center gap-2 text-sm font-bold">
          <input type="checkbox" name="atendeSus" className="h-5 w-5" /> Atende pelo SUS
        </label>
      )}
      {como === 'familia' && (
        <label className={rotulo}>
          Quem da família toca o negócio
          <input name="familiarNome" className={campo} placeholder="Ex.: cunhada Ana, sócia" />
        </label>
      )}
      {liberal && (
        <div className="grid gap-3 rounded-2xl bg-[#fbf8f0] p-3">
          <div className={grade2}>
            <label className={rotulo}>
              Registro profissional
              <input
                name="registroProfissional"
                className={campo}
                placeholder="CRM-GO 12345, OAB-GO 9876"
              />
            </label>
            <label className={rotulo}>
              Especialidades
              <input name="especialidades" className={campo} />
            </label>
          </div>
          <label className={rotulo}>
            Convênios
            <input name="convenios" className={campo} />
          </label>
          <p className="text-sm font-extrabold text-[#0b1f3a]">Onde atendo</p>
          <ListEditor
            nome="locais"
            inicial={[]}
            rotuloAdicionar="Adicionar local"
            dica="Público e particular juntos, cada local marcado. No público, só a unidade: a marcação segue o canal oficial."
            campos={[
              {
                chave: 'nome',
                rotulo: 'Local',
                placeholder: 'Hospital Exemplo, consultório, online',
              },
              {
                chave: 'tipo',
                rotulo: 'Tipo',
                tipo: 'select',
                opcoes: LOCATION_KINDS.map((k) => ({ valor: k, rotulo: LOCATION_KIND_LABELS[k] })),
              },
              {
                chave: 'regime',
                rotulo: 'Atendimento',
                tipo: 'select',
                opcoes: [
                  { valor: 'particular', rotulo: 'Particular ou convênio' },
                  { valor: 'publico', rotulo: 'Público (SUS)' },
                ],
              },
              { chave: 'dias', rotulo: 'Dias', placeholder: 'Seg. e qua.' },
              { chave: 'horario', rotulo: 'Horário', placeholder: '8h às 12h' },
              { chave: 'telefoneAgendamento', rotulo: 'Telefone de agendamento' },
            ]}
          />
        </div>
      )}
      <label className={rotulo}>
        Desde (mês e ano)
        <input type="month" name="inicio" className={campo} />
      </label>

      <fieldset className="grid gap-1">
        <legend className="text-sm font-extrabold text-[#0b1f3a]">Seu telefone pessoal</legend>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="radio" name="telefonePessoal" value="mostrar" className="h-5 w-5" /> Mostrar
          meu WhatsApp nesta página
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input
            type="radio"
            name="telefonePessoal"
            value="ocultar"
            defaultChecked
            className="h-5 w-5"
          />{' '}
          Só o contato da página
        </label>
      </fieldset>
      {!irmaos && (
        <label className="flex min-h-11 items-start gap-2 text-sm">
          <input type="checkbox" name="aceite" required className="mt-1 h-5 w-5" />
          <span>
            Li e aceito as{' '}
            <Link href="/business/regras" className="font-bold underline" target="_blank">
              regras de uso do VL6 Business
            </Link>
            .
          </span>
        </label>
      )}
      <p className={ajuda}>Publica na hora, sem fila. Depois você pode adicionar outra.</p>
    </FormBusiness>
  );
}

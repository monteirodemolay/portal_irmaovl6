'use client';

import { JOB_MODES, JOB_MODE_LABELS, JOB_TYPES, JOB_TYPE_LABELS } from '@vl6/domain';
import { salvarVagaAction } from '../actions/business-actions';
import { FormBusiness } from './form-status';
import { ajuda, campo, grade2, rotulo } from './ui';

/** Publicar vaga: quem publica escolhe as formas de candidatura. */
export function JobForm({ paginas }: { paginas: Array<{ id: string; nome: string }> }) {
  return (
    <FormBusiness action={salvarVagaAction} rotuloBotao="Publicar vaga" resetar>
      <div className={grade2}>
        <label className={rotulo}>
          Empresa
          <select name="pageId" className={campo} defaultValue={paginas[0]?.id ?? ''}>
            {paginas.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome}
              </option>
            ))}
            <option value="">Outra (escrever)</option>
          </select>
        </label>
        <label className={rotulo}>
          Se for outra, nome da empresa
          <input name="empresaNome" className={campo} />
        </label>
        <label className={rotulo}>
          Título da vaga
          <input name="titulo" required className={campo} placeholder="Vendedor de balcão" />
        </label>
        <label className={rotulo}>
          Cidade
          <input name="cidade" className={campo} defaultValue="Rio Verde" />
        </label>
        <label className={rotulo}>
          Modalidade
          <select name="modalidade" className={campo}>
            {JOB_MODES.map((m) => (
              <option key={m} value={m}>
                {JOB_MODE_LABELS[m]}
              </option>
            ))}
          </select>
        </label>
        <label className={rotulo}>
          Tipo
          <select name="tipoVaga" className={campo}>
            {JOB_TYPES.map((t) => (
              <option key={t} value={t}>
                {JOB_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
        </label>
        <label className={rotulo}>
          Área
          <input name="area" className={campo} placeholder="Vendas, saúde, administrativo" />
        </label>
        <label className={rotulo}>
          Faixa salarial (opcional)
          <input name="faixaSalarial" className={campo} />
        </label>
        <label className={rotulo}>
          Inscrições até
          <input type="date" name="prazo" required className={campo} />
        </label>
      </div>
      <label className={rotulo}>
        Descrição
        <textarea name="descricao" required minLength={10} className={`${campo} min-h-28`} />
      </label>
      <label className={rotulo}>
        Requisitos
        <textarea name="requisitos" className={`${campo} min-h-20`} />
      </label>
      <fieldset className="grid gap-2 rounded-2xl bg-[#fbf8f0] p-3">
        <legend className="text-sm font-extrabold text-[#0b1f3a]">
          Como se candidatar (uma ou mais)
        </legend>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" name="candidaturaPortal" defaultChecked className="h-5 w-5" /> Pelo
          Portal, com o currículo
        </label>
        <div className={grade2}>
          <label className={rotulo}>
            Link externo
            <input name="candidaturaLink" className={campo} />
          </label>
          <label className={rotulo}>
            E-mail
            <input name="candidaturaEmail" type="email" className={campo} />
          </label>
          <label className={rotulo}>
            WhatsApp
            <input name="candidaturaWhatsapp" type="tel" className={campo} />
          </label>
          <label className={rotulo}>
            Outro contato
            <input name="candidaturaOutro" className={campo} />
          </label>
        </div>
      </fieldset>
      <label className="flex min-h-11 items-center gap-2 text-sm font-bold">
        <input type="checkbox" name="aceitaIndicados" defaultChecked className="h-5 w-5" /> Aceita
        indicados dos Irmãos
      </label>
      <p className={ajuda}>A vaga encerra sozinha no prazo.</p>
    </FormBusiness>
  );
}

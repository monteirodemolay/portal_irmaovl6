'use client';

import { useState } from 'react';
import { MEMBER_DEGREES } from '@vl6/shared';
import type { Member } from '@vl6/domain';
import { Input, Select } from '@vl6/ui';
import { FormField } from '@/components/forms/form-field';
import { MEMBER_DEGREE_LABELS } from '@/lib/membership/member-degree-label';

/**
 * Uma pergunta só: "Iniciou na nossa Loja?" (30/12/2026). Os outros campos
 * aparecem quando a resposta é não. Usado no cadastro novo e na parte
 * Maçonaria do perfil.
 */
export function LojaDeOrigemCampos({ member }: { member?: Member }) {
  const [iniciouAqui, setIniciouAqui] = useState(member?.lojaIniciacao ? 'nao' : 'sim');
  const ingresso = member?.dataIngressoLoja
    ? new Date(member.dataIngressoLoja).toISOString().slice(0, 10)
    : '';
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-[#e4dcc6] bg-[#fffdf7] p-4">
      <FormField label="Iniciou na nossa Loja?" htmlFor="iniciouNaNossaLoja">
        <Select
          id="iniciouNaNossaLoja"
          name="iniciouNaNossaLoja"
          value={iniciouAqui}
          onChange={(event) => setIniciouAqui(event.target.value)}
        >
          <option value="sim">Sim, na Verdadeira Luz nº 6</option>
          <option value="nao">Não, veio de outra Loja</option>
        </Select>
      </FormField>
      {iniciouAqui === 'nao' && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Loja em que iniciou" htmlFor="lojaIniciacao">
              <Input
                id="lojaIniciacao"
                name="lojaIniciacao"
                required
                maxLength={150}
                placeholder="Nome e número da Loja"
                defaultValue={member?.lojaIniciacao ?? ''}
              />
            </FormField>
            <FormField label="Oriente" htmlFor="lojaIniciacaoOriente">
              <Input
                id="lojaIniciacaoOriente"
                name="lojaIniciacaoOriente"
                maxLength={120}
                placeholder="Cidade, UF"
                defaultValue={member?.lojaIniciacaoOriente ?? ''}
              />
            </FormField>
            <FormField label="Potência" htmlFor="lojaIniciacaoPotencia">
              <Input
                id="lojaIniciacaoPotencia"
                name="lojaIniciacaoPotencia"
                list="potencias-de-origem"
                maxLength={150}
                defaultValue={member?.lojaIniciacaoPotencia ?? ''}
              />
              <datalist id="potencias-de-origem">
                <option value="Grande Loja Maçônica do Estado de Goiás" />
                <option value="Grande Oriente do Brasil" />
              </datalist>
            </FormField>
            <FormField label="Data de ingresso na nossa Loja" htmlFor="dataIngressoLoja">
              <Input
                id="dataIngressoLoja"
                name="dataIngressoLoja"
                type="date"
                defaultValue={ingresso}
              />
            </FormField>
            <FormField label="Chegou à nossa Loja como" htmlFor="grauIngresso">
              <Select
                id="grauIngresso"
                name="grauIngresso"
                defaultValue={member?.grauIngresso ?? ''}
              >
                <option value="">Não informado</option>
                {MEMBER_DEGREES.map((grau) => (
                  <option key={grau} value={grau}>
                    {MEMBER_DEGREE_LABELS[grau]}
                  </option>
                ))}
              </Select>
            </FormField>
          </div>
          <p className="text-muted m-0 text-xs">
            As cerimônias feitas antes do ingresso aparecem no caminho do Irmão, mas não viram
            sessão no Acervo da nossa Loja.
          </p>
        </>
      )}
    </div>
  );
}

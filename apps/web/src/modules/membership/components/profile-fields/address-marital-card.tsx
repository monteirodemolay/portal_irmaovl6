'use client';

import { useActionState, useEffect, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { MARITAL_STATUSES, type MaritalStatus, type MemberChildValues } from '@vl6/shared';
import type { Member } from '@vl6/domain';
import { Baby, Button, Heart, Input, Select, X } from '@vl6/ui';
import { FormField } from '@/components/forms/form-field';
import { FormSectionCard } from '@/components/forms/section-card';
import { MonthSelect } from '@/components/forms/month-select';
import { useCepLookup } from '@/lib/address/use-cep-lookup';
import { UFS } from '@/lib/business/ufs';
import {
  MARITAL_STATUS_LABELS,
  maritalStatusHasSpouse,
} from '@/lib/membership/marital-status-label';
import type { ProfileFieldAction, ProfileFieldActionState } from './action-state';

const MAX_FILHOS = 12;

function toDateInputValue(date: Date | null | undefined): string {
  return date ? new Date(date).toISOString().slice(0, 10) : '';
}

function emptyFilho(): MemberChildValues {
  return { id: crypto.randomUUID(), nome: '', aniversarioDia: 1, aniversarioMes: 1 };
}

/**
 * Endereço + estado civil/cônjuge — mesmo componente usado no Meu Espaço
 * (autoatendimento) e na edição administrativa de qualquer Irmão; só a
 * `action` já vinculada pelo chamador muda entre os dois.
 */
export function AddressMaritalCard({
  member,
  action,
  partes = ['familia', 'endereco'],
  familiaVisivelPadrao = true,
}: {
  member: Member;
  action: ProfileFieldAction;
  /**
   * Ficha única (20/12/2026): Família e Endereço são seções separadas da
   * ficha. A ação grava só os campos presentes, então mostrar uma parte
   * não apaga a outra.
   */
  partes?: ('familia' | 'endereco')[];
  /** Valor da caixa da família enquanto o Irmão não registrou escolha. */
  familiaVisivelPadrao?: boolean;
}) {
  const mostraFamilia = partes.includes('familia');
  const mostraEndereco = partes.includes('endereco');
  const [state, formAction] = useActionState<ProfileFieldActionState, FormData>(action, {
    error: null,
  });
  // Fallback `'casado'` quando `estadoCivil` é `null` mas já existe
  // `conjugeNome` (cadastro herdado de importação em massa de aniversários,
  // que grava a cônjuge sem nunca tocar `estadoCivil`) — sem isso, os
  // campos da cônjuge abaixo ficavam escondidos (`maritalStatusHasSpouse`)
  // mesmo já tendo dado cadastrado, e salvar assim disparava
  // `normalizeConjugeFields` no servidor, que apagava a cônjuge por
  // `estadoCivil` não constar entre os que implicam cônjuge. Só o valor
  // inicial do formulário — passa a valer de verdade só quando o Admin
  // salvar (ver também `BackfillConjugeEstadoCivilUseCase`, que corrige o
  // cadastro já existente).
  const [estadoCivil, setEstadoCivil] = useState<MaritalStatus | ''>(
    member.estadoCivil ?? (member.conjugeNome ? 'casado' : ''),
  );
  const [conjugeNome, setConjugeNome] = useState(member.conjugeNome ?? '');
  const [cep, setCep] = useState(member.endereco?.cep ?? '');
  const [logradouro, setLogradouro] = useState(member.endereco?.logradouro ?? '');
  const [enderecoNumero, setEnderecoNumero] = useState(member.endereco?.numero ?? '');
  const [bairro, setBairro] = useState(member.endereco?.bairro ?? '');
  const [cidade, setCidade] = useState(member.endereco?.cidade ?? '');
  const [estado, setEstado] = useState(member.endereco?.estado ?? '');
  const [conjugeDataNascimento, setConjugeDataNascimento] = useState(
    toDateInputValue(member.conjugeDataNascimento),
  );
  const [conjugeAniversarioDia, setConjugeAniversarioDia] = useState(
    member.conjugeAniversarioDia ?? 1,
  );
  const [conjugeAniversarioMes, setConjugeAniversarioMes] = useState(
    member.conjugeAniversarioMes ?? 1,
  );
  const [dataCasamento, setDataCasamento] = useState(toDateInputValue(member.dataCasamento));
  const [filhos, setFilhos] = useState<MemberChildValues[]>(member.filhos ?? []);
  const { lookup, loading: cepLoading, error: cepError } = useCepLookup();

  // Sincroniza o rascunho com o `member` mais recente sempre que o servidor
  // confirma um salvamento (`revalidatePath` troca a referência do objeto,
  // `updatedAt` muda) — SEM desmontar o formulário. Antes disso dependia de
  // `key={member.updatedAt.getTime()}` no componente pai pra forçar
  // remontagem, mas remontar o cartão no meio da própria transição de
  // salvamento (o `useActionState` abaixo) descartava a instância que ainda
  // estava com `pending: true`, e a tela ficava travada em "Salvando…" pra
  // sempre — mesmo o servidor já tendo salvo com sucesso (bug relatado pelo
  // Administrador). `useEffect` evita a remontagem: o mesmo componente
  // continua de pé, só os campos são atualizados com o dado fresco.
  useEffect(() => {
    setEstadoCivil(member.estadoCivil ?? (member.conjugeNome ? 'casado' : ''));
    setConjugeNome(member.conjugeNome ?? '');
    setCep(member.endereco?.cep ?? '');
    setLogradouro(member.endereco?.logradouro ?? '');
    setEnderecoNumero(member.endereco?.numero ?? '');
    setBairro(member.endereco?.bairro ?? '');
    setCidade(member.endereco?.cidade ?? '');
    setEstado(member.endereco?.estado ?? '');
    setConjugeDataNascimento(toDateInputValue(member.conjugeDataNascimento));
    setConjugeAniversarioDia(member.conjugeAniversarioDia ?? 1);
    setConjugeAniversarioMes(member.conjugeAniversarioMes ?? 1);
    setDataCasamento(toDateInputValue(member.dataCasamento));
    setFilhos(member.filhos ?? []);
  }, [member.updatedAt]);

  function updateFilho(index: number, patch: Partial<MemberChildValues>) {
    setFilhos((current) => current.map((f, i) => (i === index ? { ...f, ...patch } : f)));
  }

  async function handleCepBlur() {
    const found = await lookup(cep);
    if (!found) return;
    setLogradouro(found.logradouro);
    setBairro(found.bairro);
    setCidade(found.cidade);
    setEstado(found.estado);
  }

  return (
    <FormSectionCard
      icon={Heart}
      title={
        mostraFamilia && mostraEndereco
          ? 'Estado civil e endereço'
          : mostraFamilia
            ? 'Estado civil, cunhada e filhos'
            : 'Endereço'
      }
      description={
        mostraFamilia
          ? 'Quem vê a cunhada e os filhos segue a escolha do Irmão na Privacidade. Estado civil e data de casamento são de uso interno da Secretaria.'
          : 'Endereço completo, de uso interno da Secretaria. Aparece aos Irmãos só se o Irmão autorizar.'
      }
    >
      <form action={formAction} className="flex flex-col gap-4">
        {mostraFamilia && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Estado civil" htmlFor="estadoCivil">
                <Select
                  id="estadoCivil"
                  name="estadoCivil"
                  value={estadoCivil}
                  onChange={(event) => setEstadoCivil(event.target.value as MaritalStatus)}
                >
                  <option value="">Selecione</option>
                  {MARITAL_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {MARITAL_STATUS_LABELS[status]}
                    </option>
                  ))}
                </Select>
              </FormField>
              {maritalStatusHasSpouse(estadoCivil || null) && (
                <>
                  <FormField label="Nome da cônjuge" htmlFor="conjugeNome">
                    <Input
                      id="conjugeNome"
                      name="conjugeNome"
                      value={conjugeNome}
                      onChange={(event) => setConjugeNome(event.target.value)}
                    />
                  </FormField>
                  <FormField label="Data de nascimento da cônjuge" htmlFor="conjugeDataNascimento">
                    <Input
                      id="conjugeDataNascimento"
                      name="conjugeDataNascimento"
                      type="date"
                      value={conjugeDataNascimento}
                      onChange={(event) => setConjugeDataNascimento(event.target.value)}
                    />
                  </FormField>
                  {!conjugeDataNascimento && (
                    <>
                      <FormField
                        label="Dia do aniversário da cônjuge"
                        htmlFor="conjugeAniversarioDia"
                        description="Quando não se sabe o ano, dá pra guardar só o dia/mês."
                      >
                        <Input
                          id="conjugeAniversarioDia"
                          name="conjugeAniversarioDia"
                          type="number"
                          min={1}
                          max={31}
                          value={conjugeAniversarioDia}
                          onChange={(event) => setConjugeAniversarioDia(Number(event.target.value))}
                        />
                      </FormField>
                      <FormField
                        label="Mês do aniversário da cônjuge"
                        htmlFor="conjugeAniversarioMes"
                      >
                        <MonthSelect
                          id="conjugeAniversarioMes"
                          name="conjugeAniversarioMes"
                          value={conjugeAniversarioMes}
                          onChange={setConjugeAniversarioMes}
                        />
                      </FormField>
                    </>
                  )}
                  <FormField label="Data de casamento" htmlFor="dataCasamento">
                    <Input
                      id="dataCasamento"
                      name="dataCasamento"
                      type="date"
                      value={dataCasamento}
                      onChange={(event) => setDataCasamento(event.target.value)}
                    />
                  </FormField>
                  <FormField label="WhatsApp da cônjuge" htmlFor="conjugeWhatsapp">
                    <Input
                      id="conjugeWhatsapp"
                      name="conjugeWhatsapp"
                      type="tel"
                      defaultValue={member.conjugeWhatsapp ?? ''}
                    />
                  </FormField>
                </>
              )}
            </div>

            {/*
          Fora do `maritalStatusHasSpouse` de propósito — filhos existem
          independente do estado civil ATUAL do Irmão (solteiro, viúvo ou
          divorciado também podem ter filhos cadastrados), diferente de
          cônjuge/data de casamento, que só fazem sentido junto de um
          relacionamento em curso. Antes ficava preso ao mesmo bloco e
          zerava a possibilidade de cadastrar filhos pra quem não estava
          casado/em união estável (bug relatado pelo Administrador).
        */}
            <div className="border-border-soft flex flex-col gap-3 border-t pt-4">
              <div className="flex items-center gap-2">
                <Baby size={16} strokeWidth={1.75} className="text-muted" />
                <p className="text-sm font-medium">Filhos</p>
              </div>
              <p className="text-muted -mt-1 text-xs">
                Só dia/mês do aniversário — sem o ano, mesmo motivo da cônjuge acima.
              </p>
              {filhos.map((filho, index) => (
                <div key={filho.id} className="flex flex-wrap items-end gap-3">
                  <div className="flex-1">
                    <FormField label="Nome" htmlFor={`filho-nome-${index}`}>
                      <Input
                        id={`filho-nome-${index}`}
                        value={filho.nome}
                        onChange={(event) => updateFilho(index, { nome: event.target.value })}
                      />
                    </FormField>
                  </div>
                  <FormField label="Dia" htmlFor={`filho-dia-${index}`}>
                    <Input
                      id={`filho-dia-${index}`}
                      type="number"
                      min={1}
                      max={31}
                      className="w-20"
                      value={filho.aniversarioDia}
                      onChange={(event) =>
                        updateFilho(index, { aniversarioDia: Number(event.target.value) })
                      }
                    />
                  </FormField>
                  <FormField label="Mês" htmlFor={`filho-mes-${index}`}>
                    <div className="w-36">
                      <MonthSelect
                        id={`filho-mes-${index}`}
                        value={filho.aniversarioMes}
                        onChange={(mes) => updateFilho(index, { aniversarioMes: mes })}
                      />
                    </div>
                  </FormField>
                  <FormField label="Sexo" htmlFor={`filho-sexo-${index}`}>
                    <select
                      id={`filho-sexo-${index}`}
                      value={filho.sexo ?? ''}
                      onChange={(event) =>
                        updateFilho(index, {
                          sexo:
                            event.target.value === 'M' || event.target.value === 'F'
                              ? event.target.value
                              : null,
                        })
                      }
                      className="border-border bg-surface h-10 w-32 rounded-xl border px-3 text-sm"
                    >
                      <option value="">Não informado</option>
                      <option value="M">Masculino</option>
                      <option value="F">Feminino</option>
                    </select>
                  </FormField>
                  <FormField label="WhatsApp" htmlFor={`filho-whatsapp-${index}`}>
                    <Input
                      id={`filho-whatsapp-${index}`}
                      type="tel"
                      className="w-40"
                      value={filho.whatsapp ?? ''}
                      onChange={(event) =>
                        updateFilho(index, { whatsapp: event.target.value || null })
                      }
                    />
                  </FormField>
                  <button
                    type="button"
                    aria-label={`Remover ${filho.nome || 'filho(a)'}`}
                    onClick={() => setFilhos((current) => current.filter((_, i) => i !== index))}
                    className="text-muted hover:text-foreground hover:bg-background mb-1.5 rounded-full p-2 transition-colors"
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
              {filhos.length < MAX_FILHOS && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-fit"
                  onClick={() => setFilhos((current) => [...current, emptyFilho()])}
                >
                  Adicionar filho(a)
                </Button>
              )}
              <input type="hidden" name="filhos" value={JSON.stringify(filhos)} />
            </div>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                name="mostrarFamiliaIrmaos"
                defaultChecked={member.familiaVisivelIrmaos ?? familiaVisivelPadrao}
                className="mt-0.5 h-4 w-4"
              />
              <span>
                <span className="font-medium">
                  Mostrar a cunhada e os filhos aos Irmãos no perfil
                </span>
                <span className="text-muted block text-xs">
                  Escolha do próprio Irmão. A Administração sempre vê.
                </span>
              </span>
            </label>
            <input type="hidden" name="familiaVisivel.__present" value="1" />
          </>
        )}

        {mostraEndereco && (
          <div
            className={
              mostraFamilia
                ? 'border-border-soft grid grid-cols-1 gap-4 border-t pt-4 sm:grid-cols-2 lg:grid-cols-3'
                : 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'
            }
          >
            <FormField
              label="CEP"
              htmlFor="cep"
              description={cepLoading ? 'Consultando…' : (cepError ?? undefined)}
            >
              <Input
                id="cep"
                name="cep"
                value={cep}
                onChange={(event) => setCep(event.target.value)}
                onBlur={handleCepBlur}
              />
            </FormField>
            <FormField label="Logradouro" htmlFor="logradouro">
              <Input
                id="logradouro"
                name="logradouro"
                value={logradouro}
                onChange={(event) => setLogradouro(event.target.value)}
              />
            </FormField>
            <FormField label="Número" htmlFor="enderecoNumero">
              <Input
                id="enderecoNumero"
                name="enderecoNumero"
                value={enderecoNumero}
                onChange={(event) => setEnderecoNumero(event.target.value)}
              />
            </FormField>
            <FormField label="Bairro" htmlFor="bairro">
              <Input
                id="bairro"
                name="bairro"
                value={bairro}
                onChange={(event) => setBairro(event.target.value)}
              />
            </FormField>
            <FormField label="Cidade" htmlFor="cidade">
              <Input
                id="cidade"
                name="cidade"
                value={cidade}
                onChange={(event) => setCidade(event.target.value)}
              />
            </FormField>
            <FormField label="Estado" htmlFor="estado">
              <Select
                id="estado"
                name="estado"
                value={estado}
                onChange={(event) => setEstado(event.target.value)}
              >
                <option value="">Selecione</option>
                {estado && !UFS.some((u) => u.sigla === estado) && (
                  <option value={estado}>{estado}</option>
                )}
                {UFS.map((uf) => (
                  <option key={uf.sigla} value={uf.sigla}>
                    {uf.sigla} · {uf.nome}
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField label="País" htmlFor="pais">
              <Input id="pais" name="pais" defaultValue={member.endereco?.pais || 'Brasil'} />
            </FormField>
          </div>
        )}
        {state.error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
        )}
        {state.success && (
          <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700">
            ✓ {state.success}
          </p>
        )}
        <SubmitButton />
      </form>
    </FormSectionCard>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" className="w-fit" disabled={pending}>
      {pending ? 'Salvando…' : 'Salvar'}
    </Button>
  );
}

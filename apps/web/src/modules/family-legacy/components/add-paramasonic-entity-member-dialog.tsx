'use client';

import { useActionState, useEffect, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import {
  PARAMASONIC_ENTITY_MEMBER_CATEGORIES,
  PARAMASONIC_ENTITY_MEMBER_CATEGORY_GROUP_BY_CATEGORY,
  PARAMASONIC_ENTITY_MEMBER_CATEGORY_GROUP_LABELS,
  PARAMASONIC_ENTITY_MEMBER_CATEGORY_LABELS,
  PARAMASONIC_ENTITY_MEMBER_SITUATION_LABELS,
  PARAMASONIC_ENTITY_MEMBER_SITUATIONS,
  PARAMASONIC_KINSHIPS_BY_KIND,
  PARAMASONIC_KINSHIP_LABELS,
  PARAMASONIC_NUCLEI_BY_KIND,
  ageFromBirthYear,
  suggestNucleus,
  type FraternalAffiliationKind,
} from '@vl6/shared';
import {
  Button,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Input,
  Plus,
  Select,
} from '@vl6/ui';
import { FormField } from '@/components/forms/form-field';
import {
  addParamasonicEntityMemberAction,
  type ParamasonicEntityActionState,
} from '../actions/paramasonic-entity-actions';

export interface MemberOption {
  id: string;
  nomeCompleto: string;
}

export interface PositionOption {
  id: string;
  nome: string;
}

export function AddParamasonicEntityMemberDialog({
  entityId,
  entityKind,
  allowLinkingMember,
  memberOptions,
  positionOptions,
}: {
  entityId: string;
  entityKind: FraternalAffiliationKind;
  /** `false` pra Fraternidade Feminina — só tem corpo próprio, nunca Irmão vinculado. */
  allowLinkingMember: boolean;
  memberOptions: MemberOption[];
  positionOptions: PositionOption[];
}) {
  const boundAction = addParamasonicEntityMemberAction.bind(null, entityId);
  const [state, formAction] = useActionState<ParamasonicEntityActionState, FormData>(boundAction, {
    error: null,
  });
  const formRef = useRef<HTMLFormElement>(null);
  const [linkMember, setLinkMember] = useState(false);
  const [anoNascimento, setAnoNascimento] = useState('');
  const kinships = PARAMASONIC_KINSHIPS_BY_KIND[entityKind] ?? [];
  const nuclei = PARAMASONIC_NUCLEI_BY_KIND[entityKind] ?? [];
  const suggested =
    anoNascimento.length === 4
      ? suggestNucleus(entityKind, ageFromBirthYear(Number(anoNascimento), new Date()))
      : null;

  useEffect(() => {
    if (state.error === null) {
      formRef.current?.reset();
      setLinkMember(false);
      setAnoNascimento('');
    }
  }, [state]);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button>
          <Plus size={16} />
          Adicionar integrante
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Adicionar integrante</DialogTitle>
        </DialogHeader>
        <form ref={formRef} action={formAction} className="flex flex-col gap-4">
          {allowLinkingMember && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={linkMember}
                onChange={(e) => setLinkMember(e.target.checked)}
              />
              É um Irmão cadastrado que ocupou/ocupa cargo nesta entidade
            </label>
          )}

          {linkMember ? (
            <FormField label="Irmão" htmlFor="memberId">
              <Select id="memberId" name="memberId" required defaultValue="">
                <option value="" disabled>
                  Selecione
                </option>
                {memberOptions.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nomeCompleto}
                  </option>
                ))}
              </Select>
            </FormField>
          ) : (
            <>
              <FormField label="Nome completo" htmlFor="nomeCompleto">
                <Input id="nomeCompleto" name="nomeCompleto" required />
              </FormField>
              <FormField
                label="Contato"
                htmlFor="contato"
                description="Opcional — e-mail ou telefone."
              >
                <Input id="contato" name="contato" />
              </FormField>
            </>
          )}

          {!linkMember && kinships.length > 0 && (
            <fieldset className="border-border flex flex-col gap-3 rounded-lg border p-3">
              <legend className="px-1 text-xs font-semibold uppercase tracking-wide">
                Vínculo com o Irmão maçom
              </legend>
              <FormField label="Parentesco" htmlFor="parentesco">
                <Select id="parentesco" name="parentesco" defaultValue="">
                  <option value="">Não informado</option>
                  {kinships.map((k) => (
                    <option key={k} value={k}>
                      {PARAMASONIC_KINSHIP_LABELS[k]}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField
                label="Irmão vinculado"
                htmlFor="irmaoVinculadoId"
                description="Obrigatório quando há parentesco. Nada do cadastro do Irmão é copiado."
              >
                <Select id="irmaoVinculadoId" name="irmaoVinculadoId" defaultValue="">
                  <option value="">Nenhum</option>
                  {memberOptions.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nomeCompleto}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField
                label="Ano de nascimento"
                htmlFor="anoNascimento"
                description="Opcional. Guardamos só o ano, para sugerir o núcleo."
              >
                <Input
                  id="anoNascimento"
                  name="anoNascimento"
                  inputMode="numeric"
                  maxLength={4}
                  value={anoNascimento}
                  onChange={(e) => setAnoNascimento(e.target.value.replace(/\D/g, ''))}
                />
              </FormField>
              {nuclei.length > 0 && (
                <FormField
                  label="Núcleo"
                  htmlFor="nucleo"
                  description={suggested ? `Sugestão pela idade: ${suggested.label}.` : 'Opcional.'}
                >
                  <Select
                    key={suggested?.key ?? 'none'}
                    id="nucleo"
                    name="nucleo"
                    defaultValue={suggested?.key ?? ''}
                  >
                    <option value="">Sem núcleo definido</option>
                    {nuclei.map((n) => (
                      <option key={n.key} value={n.key}>
                        {n.label}
                      </option>
                    ))}
                  </Select>
                </FormField>
              )}
            </fieldset>
          )}

          <FormField
            label="Cargo"
            htmlFor="cargo"
            description={
              positionOptions.length === 0
                ? 'Nenhum cargo cadastrado ainda — cadastre em "Cargos" antes de atribuir um.'
                : 'Opcional.'
            }
          >
            <Select id="cargo" name="cargo" defaultValue="">
              <option value="">Sem cargo</option>
              {positionOptions.map((p) => (
                <option key={p.id} value={p.nome}>
                  {p.nome}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField
            label="Categoria"
            htmlFor="categoria"
            description="Opcional — classificação institucional do integrante."
          >
            <Select id="categoria" name="categoria" defaultValue="">
              <option value="">Sem categoria definida</option>
              {(['membros_juvenis', 'membros_adultos', 'outros_vinculos_apoio'] as const).map(
                (group) => (
                  <optgroup
                    key={group}
                    label={PARAMASONIC_ENTITY_MEMBER_CATEGORY_GROUP_LABELS[group]}
                  >
                    {PARAMASONIC_ENTITY_MEMBER_CATEGORIES.filter(
                      (categoria) =>
                        PARAMASONIC_ENTITY_MEMBER_CATEGORY_GROUP_BY_CATEGORY[categoria] === group,
                    ).map((categoria) => (
                      <option key={categoria} value={categoria}>
                        {PARAMASONIC_ENTITY_MEMBER_CATEGORY_LABELS[categoria]}
                      </option>
                    ))}
                  </optgroup>
                ),
              )}
            </Select>
          </FormField>
          <FormField label="Situação" htmlFor="situacao">
            <Select id="situacao" name="situacao" required defaultValue="ativo">
              {PARAMASONIC_ENTITY_MEMBER_SITUATIONS.map((situacao) => (
                <option key={situacao} value={situacao}>
                  {PARAMASONIC_ENTITY_MEMBER_SITUATION_LABELS[situacao]}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Data de ingresso" htmlFor="dataIngresso" description="Opcional.">
            <Input id="dataIngresso" name="dataIngresso" type="date" />
          </FormField>

          {state.error && <p className="text-sm text-red-600">{state.error}</p>}
          <SubmitButton />
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-fit">
      {pending ? 'Adicionando…' : 'Adicionar'}
    </Button>
  );
}

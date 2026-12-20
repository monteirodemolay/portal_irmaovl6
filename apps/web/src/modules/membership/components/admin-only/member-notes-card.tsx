'use client';

import { useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import type { Member } from '@vl6/domain';
import { Button, NotebookText, Textarea } from '@vl6/ui';
import { FormField } from '@/components/forms/form-field';
import { FormSectionCard } from '@/components/forms/section-card';
import type { ProfileFieldAction, ProfileFieldActionState } from '../profile-fields/action-state';

/**
 * Biografia e observações internas — exclusivo da edição administrativa;
 * nenhuma tela de autoatendimento os edita hoje.
 *
 * Não edita mais `Member.redesSociais` (Instagram/Facebook/LinkedIn) —
 * campo legado que nunca aparecia no Perfil público (que sempre usou
 * `MemberCentralProfile.externalLinks`, um conjunto totalmente separado).
 * Eram dois lugares diferentes pra cadastrar a mesma coisa, sem se
 * comunicar; a Administração já edita o conjunto que REALMENTE aparece no
 * Perfil via "Cadastro assistido" (`AssistedContentSections`, seção "Redes
 * e perfis externos"). `Member.redesSociais` fica só como dado legado, sem
 * mais tela nenhuma editando — nunca removido do tipo pra não perder o que
 * já foi preenchido antes.
 */
export function MemberNotesCard({
  member,
  action,
  parte = 'observacoes',
}: {
  member: Member;
  action: ProfileFieldAction;
  /**
   * Ficha única (20/12/2026): Observações ficam em "Só a Administração" e a
   * autorização de divulgação externa em "Privacidade". A biografia antiga
   * não tem mais campo: o texto foi para a Apresentação (fica guardado).
   */
  parte?: 'observacoes' | 'divulgacao';
}) {
  const [state, formAction] = useActionState<ProfileFieldActionState, FormData>(action, {
    error: null,
  });

  return (
    <FormSectionCard
      icon={NotebookText}
      title={parte === 'observacoes' ? 'Observações da Secretaria' : 'Divulgação externa'}
    >
      <form action={formAction} className="flex flex-col gap-4">
        {parte === 'observacoes' && (
          <FormField label="Observações" htmlFor="observacoes">
            <Textarea id="observacoes" name="observacoes" defaultValue={member.observacoes ?? ''} />
          </FormField>
        )}
        {parte === 'divulgacao' && (
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              id="autorizaDivulgacaoExterna"
              name="autorizaDivulgacaoExterna"
              defaultChecked={member.autorizaDivulgacaoExterna}
              className="mt-0.5"
            />
            <span>
              <span className="font-medium">Autoriza divulgação externa</span>
              <span className="text-muted block text-xs">
                Permite que nome, foto e data de aniversário deste Irmão sejam usados em artes da
                Central de Comunicação publicadas fora do Portal (Instagram, WhatsApp). Sem esta
                autorização, nenhuma publicação de aniversário é gerada para ele.
              </span>
            </span>
            {/* Desmarcado, o navegador não envia a caixa: este campo depois dela garante "não". */}
            <input type="hidden" name="autorizaDivulgacaoExterna" value="off" />
          </label>
        )}
        {state.error && <p className="text-sm text-red-600">{state.error}</p>}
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

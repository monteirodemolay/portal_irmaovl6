/**
 * Resposta de "Entra em alguma biografia?". Formulário sem a pergunta não
 * muda o que já estava marcado.
 */
export function biografiaDoFormulario(formData: FormData): { biografiaDe?: string | null } {
  const escolha = formData.get('biografia');
  if (escolha === null) return {};
  if (escolha === 'gestao') return { biografiaDe: 'gestao' };
  if (escolha !== 'irmao') return { biografiaDe: null };
  return { biografiaDe: String(formData.get('biografiaIrmao') ?? '') || null };
}

/**
 * Como a outra ponta de um laço aparece para `meuId` ("pai", "irmão",
 * "afilhado maçônico"). Usado no Legado da família do Editar perfil e no
 * aviso ao Irmão citado. Rótulo em minúsculas, para entrar no meio da frase.
 */
export function rotuloDoOutroNoLaco(
  laco: {
    fromId: string;
    toId: string;
    fromKind: string;
    toKind: string;
    relationKind: string;
    parentRole: string | null;
    childRole: string | null;
    declaredLabel: string | null;
  },
  meuId: string,
): string {
  const outroEhFrom = laco.toId === meuId;
  const outroEhIrmao = (outroEhFrom ? laco.fromKind : laco.toKind) === 'member';
  switch (laco.relationKind) {
    case 'parent_of':
    case 'adoptive_parent_of':
      if (outroEhFrom) {
        if (laco.parentRole === 'mae') return 'mãe';
        if (laco.parentRole === 'pai' || outroEhIrmao) return 'pai';
        return 'pai ou mãe';
      }
      if (laco.childRole === 'filha') return 'filha';
      if (laco.childRole === 'filho' || outroEhIrmao) return 'filho';
      return 'filho ou filha';
    case 'spouse_of':
      return 'cônjuge';
    case 'partner_of':
      return 'companheiro ou companheira';
    case 'sibling_of':
      return outroEhIrmao ? 'irmão' : 'irmão ou irmã';
    case 'sponsor_of':
      return outroEhFrom ? 'padrinho maçônico' : 'afilhado maçônico';
    case 'step_parent_of':
      return outroEhFrom ? 'padrasto ou madrasta' : 'enteado ou enteada';
    case 'guardian_of':
      return outroEhFrom ? 'responsável' : 'sob sua responsabilidade';
    default:
      return (laco.declaredLabel ?? 'parente').toLowerCase();
  }
}

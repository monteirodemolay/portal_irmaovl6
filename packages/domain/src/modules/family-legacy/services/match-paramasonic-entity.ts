import { normalizeNameForSearch, type FraternalAffiliationKind } from '@vl6/shared';

export interface EntidadeParaLigar {
  id: string;
  kind: FraternalAffiliationKind;
  name: string;
  shortName: string;
  unitNumber: string | null;
}

const soDigitos = (valor: string | null) => (valor ?? '').replace(/\D/g, '').replace(/^0+/, '');

/**
 * Acha a página da paramaçônica de um registro escrito à mão ("Capítulo
 * Estrela, nº 42"). Só liga com a mesma ordem e o mesmo número ou o mesmo
 * nome; números diferentes nunca ligam, mesmo com nome igual. Na dúvida
 * (mais de uma opção), não liga.
 */
export function entidadeDoRegistro<E extends EntidadeParaLigar>(
  registro: {
    affiliationKind: FraternalAffiliationKind;
    unidadeNome: string | null;
    unidadeNumero: string | null;
  },
  entidades: readonly E[],
): E | null {
  const daOrdem = entidades.filter((e) => e.kind === registro.affiliationKind);
  const numero = soDigitos(registro.unidadeNumero);
  const nome = normalizeNameForSearch(registro.unidadeNome ?? '');
  if (!numero && !nome) return null;
  const achadas = daOrdem.filter((e) => {
    const numeroEntidade = soDigitos(e.unitNumber);
    if (numero && numeroEntidade) return numero === numeroEntidade;
    if (!nome) return false;
    return [e.name, e.shortName].some((n) => normalizeNameForSearch(n) === nome);
  });
  return achadas.length === 1 ? achadas[0]! : null;
}

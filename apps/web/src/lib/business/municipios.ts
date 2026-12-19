import dados from './municipios-ibge.json';
import { isSiglaUf, type SiglaUf } from './ufs';

/** Municípios do IBGE por UF (5.571 nomes, ordem alfabética). */
const MUNICIPIOS = dados as unknown as Record<SiglaUf, string[]>;

export function municipiosDaUf(uf: string): string[] {
  const sigla = uf.trim().toUpperCase();
  return isSiglaUf(sigla) ? MUNICIPIOS[sigla] : [];
}

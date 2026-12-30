import type { Member } from '../entities/member.entity';

type CamposDeOrigem = Pick<Member, 'dataElevacao' | 'dataExaltacao'> &
  Partial<
    Pick<
      Member,
      | 'lojaIniciacao'
      | 'lojaIniciacaoOriente'
      | 'lojaIniciacaoPotencia'
      | 'dataIngressoLoja'
      | 'grauIngresso'
    >
  >;

export interface CerimoniasForaDaLoja {
  iniciacao: boolean;
  elevacao: boolean;
  exaltacao: boolean;
}

/** Irmão iniciado em outra Loja, que depois ingressou na nossa. */
export function veioDeOutraLoja(member: CamposDeOrigem): boolean {
  return Boolean(member.lojaIniciacao?.trim());
}

/**
 * Quais cerimônias do Irmão aconteceram em outra Loja (pedido de Luís,
 * 30/12/2026). A resposta vem do grau em que ele chegou; sem o grau, da
 * comparação com a data de ingresso. Uma cerimônia de outra Loja nunca vira
 * sessão no nosso Acervo nem liga o Irmão a colegas de cerimônia daqui.
 */
export function cerimoniasForaDaLoja(member: CamposDeOrigem): CerimoniasForaDaLoja {
  if (!veioDeOutraLoja(member)) return { iniciacao: false, elevacao: false, exaltacao: false };
  const { grauIngresso, dataIngressoLoja } = member;
  const antesDoIngresso = (data: Date | null) =>
    Boolean(data && dataIngressoLoja && new Date(data) < new Date(dataIngressoLoja));
  return {
    iniciacao: true,
    elevacao: grauIngresso ? grauIngresso !== 'aprendiz' : antesDoIngresso(member.dataElevacao),
    exaltacao: grauIngresso ? grauIngresso === 'mestre' : antesDoIngresso(member.dataExaltacao),
  };
}

/** Origem mostrada na linha do tempo do perfil; `null` para quem iniciou aqui. */
export interface OrigemMaconicaDTO {
  loja: string;
  oriente: string | null;
  potencia: string | null;
  dataIngresso: Date | null;
  fora: CerimoniasForaDaLoja;
}

export function origemMaconica(member: CamposDeOrigem): OrigemMaconicaDTO | null {
  if (!veioDeOutraLoja(member)) return null;
  return {
    loja: member.lojaIniciacao!.trim(),
    oriente: member.lojaIniciacaoOriente?.trim() || null,
    potencia: member.lojaIniciacaoPotencia?.trim() || null,
    dataIngresso: member.dataIngressoLoja ?? null,
    fora: cerimoniasForaDaLoja(member),
  };
}

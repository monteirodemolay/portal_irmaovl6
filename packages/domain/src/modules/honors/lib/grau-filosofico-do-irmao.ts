import type { PhilosophicalJourney } from '../entities/philosophical-journey.entity';

/** Marca, em `Member.dadosUnificados`, de que o grau já vale só pelas jornadas. */
export const DADO_GRAU_FILOSOFICO = 'grauFilosofico';
export const RITO_DO_GRAU_INFORMADO = 'Rito Escocês Antigo e Aceito';

type Jornada = Pick<PhilosophicalJourney, 'grau' | 'visivel'> &
  Partial<Pick<PhilosophicalJourney, 'deletedAt' | 'informadoPeloIrmao'>>;

/** Grau REAA (4 a 33) escrito na jornada, ou `null`. */
export function numeroDoGrau(grau: string | null): number | null {
  const numero = Number((grau ?? '').match(/\d+/)?.[0]);
  return Number.isInteger(numero) && numero >= 4 && numero <= 33 ? numero : null;
}

function maior(jornadas: readonly Jornada[]): number | null {
  const graus = jornadas.map((j) => numeroDoGrau(j.grau)).filter((n) => n !== null);
  return graus.length ? Math.max(...graus) : null;
}

/** Maior grau lançado pela Secretaria, visível ou não. */
export function grauDaSecretaria(jornadas: readonly Jornada[]): number | null {
  return maior(jornadas.filter((j) => !j.deletedAt && !j.informadoPeloIrmao));
}

/**
 * Grau que o perfil mostra: o maior lançado pela Secretaria entre os visíveis
 * ou, sem nenhum, o que o Irmão informou e quis mostrar.
 */
export function grauFilosoficoDasJornadas(jornadas: readonly Jornada[]): number | null {
  const visiveis = jornadas.filter((j) => j.visivel && !j.deletedAt);
  return (
    maior(visiveis.filter((j) => !j.informadoPeloIrmao)) ??
    maior(visiveis.filter((j) => j.informadoPeloIrmao))
  );
}

/**
 * O que o Irmão informou e se quis mostrar. O campo antigo do cadastro só
 * serve de reserva enquanto o grau não foi unificado (documento 41).
 */
export function grauInformadoPeloIrmao(
  member: {
    grauFilosofico?: number | null;
    mostrarGrauFilosofico?: boolean;
    dadosUnificados?: string[];
  },
  jornadas: readonly Jornada[] = [],
): { grau: number | null; mostrar: boolean } {
  const jornada = jornadas.find((j) => j.informadoPeloIrmao && !j.deletedAt);
  if (jornada) return { grau: numeroDoGrau(jornada.grau), mostrar: jornada.visivel };
  if (member.dadosUnificados?.includes(DADO_GRAU_FILOSOFICO)) return { grau: null, mostrar: false };
  return { grau: member.grauFilosofico ?? null, mostrar: member.mostrarGrauFilosofico ?? false };
}

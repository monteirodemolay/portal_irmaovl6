import { grauInformadoPeloIrmao } from '@vl6/domain';
import {
  MEMBER_TITLE_LABELS,
  EDUCATION_LEVEL_LABELS,
  HONOR_TYPE_LABELS,
  type HonorTypeKey,
} from '@vl6/shared';
import type {
  Honor,
  Member,
  MemberCentralProfile,
  MemberTitle,
  PhilosophicalJourney,
} from '@vl6/domain';
import { ordenarFormacoes } from '@/lib/membership/periodo-do-curriculo';
import type { PublicBiographySource } from './public-biography-view';

type DoPerfil = Pick<
  PublicBiographySource,
  | 'titulos'
  | 'honrarias'
  | 'filosofico'
  | 'formacao'
  | 'trabalho'
  | 'lattes'
  | 'instituicoes'
>;

function ano(data: Date | string | null | undefined): number | null {
  if (!data) return null;
  const valor = new Date(data).getUTCFullYear();
  return Number.isNaN(valor) ? null : valor;
}

function periodo(item: { dataInicio: Date | null; dataFim: Date | null; atual: boolean }): string {
  const de = ano(item.dataInicio);
  const ate = item.atual ? null : ano(item.dataFim);
  if (item.atual) return de ? ` (desde ${de})` : '';
  if (de && ate && de !== ate) return ` (${de} a ${ate})`;
  return de || ate ? ` (${ate ?? de})` : '';
}

function linha(...partes: Array<string | null | undefined>): string {
  return partes
    .map((parte) => parte?.trim())
    .filter(Boolean)
    .join(', ');
}

/** Só o endereço oficial do CNPq vira botão no Site. */
export function lattesPublico(url: string | null | undefined): string | null {
  try {
    const endereco = new URL(url?.trim() ?? '');
    return endereco.hostname === 'lattes.cnpq.br' || endereco.hostname === 'buscatextual.cnpq.br'
      ? endereco.href.replace(/^http:/, 'https:')
      : null;
  } catch {
    return null;
  }
}

/**
 * O que a biografia aproveita do perfil do Portal, em frases curtas e só
 * com o ano. Telefone, endereço, documentos, notas e arquivos nunca saem.
 */
export function perfilParaBiografia(
  member: Pick<Member, 'grauFilosofico' | 'dadosUnificados'>,
  titulos: MemberTitle[],
  honrarias: Honor[],
  jornada: PhilosophicalJourney[],
  central: MemberCentralProfile | null,
): DoPerfil {
  const formacoes = ordenarFormacoes(central?.formacaoAcademica ?? []).map(
    (f) =>
      `${linha(f.curso || (f.nivel ? EDUCATION_LEVEL_LABELS[f.nivel] : null), f.instituicao)}${periodo(f)}`,
  );
  const certificados = (central?.certificados ?? []).map((c) => {
    const emissao = ano(c.dataEmissao);
    return `${linha(c.nome, c.organizacao)}${emissao ? ` (${emissao})` : ''}`;
  });
  const antiga = central?.formacao?.trim();
  const graus = jornada
    .filter((passo) => !passo.deletedAt && passo.grau?.trim())
    .map((passo) => {
      const grau = passo.grau!.trim();
      return linha(/^\d/.test(grau) ? `Grau ${grau}` : grau, passo.rito);
    });
  return {
    titulos: [
      ...new Set(
        titulos
          .filter((titulo) => !titulo.deletedAt)
          .map((titulo) =>
            titulo.titulo === 'outro'
              ? (titulo.tituloOutro ?? '').trim()
              : MEMBER_TITLE_LABELS[titulo.titulo],
          )
          .filter(Boolean),
      ),
    ],
    honrarias: honrarias
      .filter((honra) => !honra.deletedAt)
      .map((honra) => {
        const quando = ano(honra.data);
        const nome = honra.nomeOficial?.trim() || HONOR_TYPE_LABELS[honra.tipo as HonorTypeKey];
        return `${linha(nome, honra.instituicaoConcedente)}${quando ? ` (${quando})` : ''}`;
      }),
    filosofico: graus.length
      ? graus
      : grauInformadoPeloIrmao(member, jornada).grau
        ? [`Grau ${grauInformadoPeloIrmao(member, jornada).grau}`]
        : [],
    formacao: [...(formacoes.length ? formacoes : antiga ? [antiga] : []), ...certificados],
    trabalho: ordenarFormacoes(central?.historicoProfissional ?? []).map(
      (t) => `${linha(t.cargo, t.empresa)}${periodo(t)}`,
    ),
    lattes: lattesPublico(central?.externalLinks?.lattes),
    instituicoes: (central?.afiliacoes ?? []).map((a) => linha(a.nomeInstituicao, a.papel)),
  };
}

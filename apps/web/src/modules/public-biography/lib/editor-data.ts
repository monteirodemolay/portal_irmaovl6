import 'server-only';
import type { BiographyFamilySubmission, PublicBiography } from '@vl6/domain';
import { publicBiographySlug } from '@vl6/domain';
import type { PublicBiographyEditorValues } from '../components/public-biography-editor';
import type { FamilySubmissionItem } from '../components/family-links-panel';

const DATA = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'America/Sao_Paulo',
});

export function editorValues(
  bio: PublicBiography | null,
  nomeCompleto: string,
): PublicBiographyEditorValues {
  return {
    mostrar: {
      datas: bio?.mostrar.datas ?? false,
      loja: bio?.mostrar.loja ?? false,
      maconica: bio?.mostrar.maconica ?? false,
      vida: bio?.mostrar.vida ?? false,
      palavras: bio?.mostrar.palavras ?? false,
      familia: bio?.mostrar.familia ?? false,
    },
    cidadeNatal: bio?.cidadeNatal ?? '',
    lemaGestao: bio?.lemaGestao ?? '',
    marcoGestao: bio?.marcoGestao ?? '',
    realizacoes: bio?.realizacoes ?? '',
    servicosComunidade: bio?.servicosComunidade ?? '',
    obras: bio?.obras ?? '',
    quemSou: bio?.quemSou ?? '',
    gestaoDeixou: bio?.gestaoDeixou ?? '',
    palavraFutura: bio?.palavraFutura ?? '',
    memoriaTexto: bio?.memoria.texto ?? '',
    memoriaFrase: bio?.memoria.frase ?? '',
    memoriaAutor: bio?.memoria.autorNome ?? '',
    memoriaParentesco: bio?.memoria.parentesco ?? '',
    memoriaNomes: bio?.memoria.nomesFamiliares ?? '',
    fontes: bio?.fontes ?? '',
    publicada: bio?.situacaoPublicacao === 'publicado',
    atualizadaEm: bio ? DATA.format(new Date(bio.updatedAt)) : null,
    slug: bio?.slug ?? publicBiographySlug(nomeCompleto),
  };
}

export function submissionItems(
  submissions: BiographyFamilySubmission[],
  agora: Date,
): FamilySubmissionItem[] {
  return submissions.map((item) => ({
    id: item.id,
    situacao: item.situacao,
    criadoEm: DATA.format(new Date(item.createdAt)),
    expiraEm: DATA.format(new Date(item.expiraEm)),
    expirado: new Date(item.expiraEm).getTime() <= agora.getTime(),
    autorNome: item.autorNome,
    parentesco: item.parentesco,
    texto: item.texto,
    frase: item.frase,
    nomesFamiliares: item.nomesFamiliares,
    mostrarNomes: item.mostrarNomes,
  }));
}

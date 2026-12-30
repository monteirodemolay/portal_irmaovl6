import {
  normalizeText,
  type BusinessPage,
  type BusinessResume,
  type CentralCertificateEntry,
  type CentralEducationEntry,
  type CentralEmploymentEntry,
  type PublicMemberProfileDTO,
} from '@vl6/domain';
import type { EducationLevelKey } from '@vl6/shared';

/**
 * Cadastro único do currículo (pedido de Luís, 30/12/2026: "Sempre unifique
 * aquilo que for possível"). Formações, certificados, empregos, competências e
 * resumo moram no perfil do Irmão; o currículo do VL6 Business lê de lá.
 * O que já tinha sido digitado no currículo entra na lista do perfil por
 * `unirCurriculo`, sem repetir o que é igual, e passa de vez para o perfil
 * quando o Irmão salva a parte "Trabalho e formação".
 */
export interface DadosDoCurriculo {
  resumoProfissional: string | null;
  formacaoAcademica: CentralEducationEntry[];
  certificados: CentralCertificateEntry[];
  historicoProfissional: CentralEmploymentEntry[];
  competencias: string[];
}

type CurriculoAntigo = Pick<
  BusinessResume,
  'resumo' | 'formacao' | 'complementar' | 'atuacao' | 'aptidoes'
>;

/** Campos do currículo que ficam vazios depois de passados para o perfil. */
export const CURRICULO_PASSADO_AO_PERFIL = {
  resumo: null,
  formacao: [],
  complementar: [],
  atuacao: [],
  aptidoes: [],
} satisfies CurriculoAntigo;

const NIVEIS: Record<string, EducationLevelKey> = {
  'ensino fundamental': 'ensino_fundamental',
  'ensino medio': 'ensino_medio',
  tecnico: 'tecnico',
  graduacao: 'graduacao',
  especializacao: 'pos_graduacao',
  mba: 'pos_graduacao',
  mestrado: 'mestrado',
  doutorado: 'doutorado',
  'pos-doutorado': 'pos_doutorado',
};

export const SEM_INSTITUICAO = 'Instituição não informada';

const chave = (v: string | null | undefined) => normalizeText(v).replace(/\s+/g, ' ');

/** "2018-03", "03/2018" ou "2018"; outro texto volta como `null`. */
export function lerDataAntiga(valor: string | null): { data: Date; semMes: boolean } | null {
  const v = (valor ?? '').trim();
  const iso = /^(\d{4})(?:[-/](\d{1,2}))?$/.exec(v);
  const br = /^(\d{1,2})[-/](\d{4})$/.exec(v);
  const ano = Number(iso?.[1] ?? br?.[2] ?? 0);
  const mes = iso?.[2] ?? br?.[1];
  if (ano < 1900 || ano > 2100) return null;
  if (mes !== undefined && (Number(mes) < 1 || Number(mes) > 12)) return null;
  return { data: new Date(Date.UTC(ano, mes ? Number(mes) - 1 : 0, 1)), semMes: !mes };
}

/** Junta dois textos sem repetir e sem perder nenhum dos dois. */
function juntar(a: string | null | undefined, b: string | null | undefined): string | null {
  const [x, y] = [a?.trim() ?? '', b?.trim() ?? ''];
  if (!x || !y) return x || y || null;
  if (chave(x).includes(chave(y))) return x;
  if (chave(y).includes(chave(x))) return y;
  return `${x}\n${y}`;
}

const mesmoOuVazio = (a: string | null | undefined, b: string | null | undefined) =>
  !chave(a) || !chave(b) || chave(a) === chave(b);

const dataCompativel = (
  a: Date | null,
  aSemMes: boolean | undefined,
  b: Date | null,
  bSemMes: boolean | undefined,
) =>
  !a ||
  !b ||
  (a.getUTCFullYear() === b.getUTCFullYear() &&
    (Boolean(aSemMes) || Boolean(bSemMes) || a.getUTCMonth() === b.getUTCMonth()));

function formacaoAntiga(f: CurriculoAntigo['formacao'][number]): CentralEducationEntry {
  const nivel = NIVEIS[chave(f.nivel)] ?? null;
  const ano = lerDataAntiga(f.ano);
  const sobras = [
    // MBA vira pós-graduação na lista de níveis; o nome dado pelo Irmão fica.
    f.nivel && (!nivel || chave(f.nivel) === 'mba') ? `Nível: ${f.nivel}` : null,
    f.ano && !ano ? `Conclusão: ${f.ano}` : null,
  ].filter(Boolean);
  return {
    id: f.id,
    nivel,
    instituicao: f.instituicao.trim() || SEM_INSTITUICAO,
    curso: f.curso || null,
    dataInicio: null,
    dataFim: ano?.data ?? null,
    fimSemMes: ano?.semMes ?? false,
    atual: false,
    descricao: sobras.join('\n') || null,
  };
}

function cursoAntigo(c: CurriculoAntigo['complementar'][number]): CentralCertificateEntry {
  const ano = lerDataAntiga(c.ano);
  return {
    id: c.id,
    nome: c.curso,
    organizacao: c.instituicao,
    cargaHoraria: c.cargaHoraria,
    dataEmissao: ano?.data ?? null,
    emissaoSemMes: ano?.semMes ?? false,
    dataValidade: null,
    credencialId: null,
    credencialUrl: null,
  };
}

function empregoAntigo(e: CurriculoAntigo['atuacao'][number]): CentralEmploymentEntry {
  const inicio = lerDataAntiga(e.inicio);
  const fim = lerDataAntiga(e.fim);
  const sobras = [
    e.inicio && !inicio ? `Início: ${e.inicio}` : null,
    e.fim && !fim ? `Fim: ${e.fim}` : null,
  ].filter(Boolean);
  return {
    id: e.id,
    empresa: e.organizacao,
    cargo: e.cargo || null,
    dataInicio: inicio?.data ?? null,
    inicioSemMes: inicio?.semMes ?? false,
    dataFim: fim?.data ?? null,
    fimSemMes: fim?.semMes ?? false,
    // No currículo antigo, fim vazio queria dizer "atual".
    atual: !e.fim,
    descricao: juntar(e.descricao, sobras.join('\n')),
    pageId: e.pageId ?? null,
  };
}

/** Junta cada item antigo ao igual que já existe; sem igual, entra no fim. */
function unirLista<T extends { id: string }>(
  atuais: readonly T[],
  antigos: readonly T[],
  unir: (atual: T, antigo: T) => T | null,
): T[] {
  const lista = [...atuais];
  for (const antigo of antigos) {
    let achou = false;
    for (let i = 0; i < lista.length && !achou; i++) {
      const unido = unir(lista[i]!, antigo);
      if (unido) {
        lista[i] = unido;
        achou = true;
      }
    }
    if (!achou) lista.push(antigo);
  }
  return lista;
}

function unirFormacao(a: CentralEducationEntry, b: CentralEducationEntry) {
  const instA = a.instituicao === SEM_INSTITUICAO ? '' : a.instituicao;
  const instB = b.instituicao === SEM_INSTITUICAO ? '' : b.instituicao;
  if (!chave(a.curso) || chave(a.curso) !== chave(b.curso)) return null;
  if (!mesmoOuVazio(instA, instB)) return null;
  if (a.nivel && b.nivel && a.nivel !== b.nivel) return null;
  if (a.atual && b.dataFim) return null;
  if (!dataCompativel(a.dataFim, a.fimSemMes, b.dataFim, b.fimSemMes)) return null;
  return {
    ...a,
    nivel: a.nivel ?? b.nivel,
    instituicao: instA || instB || SEM_INSTITUICAO,
    ...(a.dataFim ? {} : { dataFim: b.dataFim, fimSemMes: b.fimSemMes }),
    descricao: juntar(a.descricao, b.descricao),
  };
}

function unirCertificado(a: CentralCertificateEntry, b: CentralCertificateEntry) {
  if (chave(a.nome) !== chave(b.nome) || !mesmoOuVazio(a.organizacao, b.organizacao)) return null;
  if (!mesmoOuVazio(a.cargaHoraria, b.cargaHoraria)) return null;
  if (!dataCompativel(a.dataEmissao, a.emissaoSemMes, b.dataEmissao, b.emissaoSemMes)) return null;
  return {
    ...a,
    organizacao: a.organizacao || b.organizacao,
    cargaHoraria: a.cargaHoraria || b.cargaHoraria,
    ...(a.dataEmissao ? {} : { dataEmissao: b.dataEmissao, emissaoSemMes: b.emissaoSemMes }),
  };
}

function unirEmprego(a: CentralEmploymentEntry, b: CentralEmploymentEntry) {
  if (chave(a.empresa) !== chave(b.empresa) || !mesmoOuVazio(a.cargo, b.cargo)) return null;
  // Duas passagens pela mesma empresa continuam sendo dois empregos.
  if (a.atual !== b.atual) return null;
  if (!dataCompativel(a.dataInicio, a.inicioSemMes, b.dataInicio, b.inicioSemMes)) return null;
  if (!dataCompativel(a.dataFim, a.fimSemMes, b.dataFim, b.fimSemMes)) return null;
  return {
    ...a,
    cargo: a.cargo || b.cargo,
    ...(a.dataInicio ? {} : { dataInicio: b.dataInicio, inicioSemMes: b.inicioSemMes }),
    ...(a.dataFim ? {} : { dataFim: b.dataFim, fimSemMes: b.fimSemMes }),
    descricao: juntar(a.descricao, b.descricao),
    pageId: a.pageId ?? b.pageId ?? null,
  };
}

function unirTextos(a: readonly string[], b: readonly string[]): string[] {
  const vistos = new Set(a.map(chave));
  return [...a, ...b.filter((t) => !vistos.has(chave(t)) && vistos.add(chave(t)))];
}

/** Perfil mais o que ainda está só no currículo do VL6 Business. */
export function unirCurriculo(
  perfil: Partial<DadosDoCurriculo> | null | undefined,
  curriculo: CurriculoAntigo | null | undefined,
): DadosDoCurriculo {
  return {
    resumoProfissional: juntar(perfil?.resumoProfissional, curriculo?.resumo),
    formacaoAcademica: unirLista(
      perfil?.formacaoAcademica ?? [],
      (curriculo?.formacao ?? []).map(formacaoAntiga),
      unirFormacao,
    ),
    certificados: unirLista(
      perfil?.certificados ?? [],
      (curriculo?.complementar ?? []).map(cursoAntigo),
      unirCertificado,
    ),
    historicoProfissional: unirLista(
      perfil?.historicoProfissional ?? [],
      (curriculo?.atuacao ?? []).map(empregoAntigo),
      unirEmprego,
    ),
    competencias: unirTextos(perfil?.competencias ?? [], curriculo?.aptidoes ?? []),
  };
}

/** Ainda há algo digitado só no currículo, a passar para o perfil? */
export function temDadosSoNoCurriculo(curriculo: CurriculoAntigo | null | undefined): boolean {
  return Boolean(
    curriculo &&
    (curriculo.resumo ||
      curriculo.formacao.length ||
      curriculo.complementar.length ||
      curriculo.atuacao.length ||
      curriculo.aptidoes.length),
  );
}

export function curriculoDoIrmao(
  resumes: readonly BusinessResume[] | null | undefined,
  memberId: string,
): BusinessResume | null {
  return (
    resumes?.find(
      (r) => r.ownerMemberId === memberId && r.tipo === 'irmao' && r.deletedAt === null,
    ) ?? null
  );
}

/**
 * Perfil que os Irmãos veem, com o que ainda está só no currículo. Só junta
 * em bloco que o Irmão liberou: bloco fechado (`null`) continua fechado.
 */
export function perfilComCurriculo(
  perfil: PublicMemberProfileDTO | null,
  curriculo: BusinessResume | null,
): PublicMemberProfileDTO | null {
  if (!perfil || !curriculo || !perfil.profissional) return perfil;
  const u = unirCurriculo(
    {
      ...perfil.profissional,
      formacaoAcademica: perfil.formacaoAcademica ?? [],
      certificados: perfil.certificados ?? [],
      competencias: perfil.competencias ?? [],
    },
    curriculo,
  );
  return {
    ...perfil,
    profissional: {
      ...perfil.profissional,
      resumoProfissional: u.resumoProfissional,
      historicoProfissional: u.historicoProfissional,
    },
    formacaoAcademica: u.formacaoAcademica,
    certificados: u.certificados,
    competencias: perfil.competencias ? u.competencias : null,
  };
}

/** Escolha inicial de mostrar o perfil no currículo, enquanto o Irmão não decidiu. */
export function mostraPerfilPorPadrao(
  curriculo: BusinessResume | null,
  profissionalLiberado: boolean,
): boolean {
  if (!curriculo) return true;
  return curriculo.usaDadosDoPerfil ?? (temDadosSoNoCurriculo(curriculo) || profissionalLiberado);
}

/** Página do Business da empresa: a ligada ou a de mesmo nome. */
export function paginaDaEmpresa<
  P extends Pick<BusinessPage, 'id' | 'nome' | 'deletedAt' | 'ativo'>,
>(
  paginas: readonly P[] | null | undefined,
  empresa: string | null | undefined,
  pageId?: string | null,
): P | null {
  const vivas = (paginas ?? []).filter((p) => p.deletedAt === null && p.ativo !== false);
  const ligada = pageId ? vivas.find((p) => p.id === pageId) : null;
  if (ligada) return ligada;
  if (!chave(empresa)) return null;
  const iguais = vivas.filter((p) => chave(p.nome) === chave(empresa));
  // Duas páginas com o mesmo nome: não dá para saber qual é, então não liga.
  return iguais.length === 1 ? iguais[0]! : null;
}

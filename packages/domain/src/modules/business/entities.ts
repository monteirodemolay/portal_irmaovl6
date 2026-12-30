import type { BaseEntity } from '../../shared/base-entity';

/**
 * VL6 Business (especificação consolidada v3, 18/12/2026): páginas de
 * empresas, profissionais, órgãos e instituições onde os Irmãos trabalham,
 * vagas, currículos e indicados. Tudo fechado aos Irmãos logados; nada
 * aparece no Site público. Arquivos (logo, portfólio, catálogo, currículo)
 * ficam no Wix Media; aqui só textos e endereços.
 *
 * Datas dentro de listas ficam como texto (`AAAA-MM` ou `AAAA`), porque o
 * conversor do Firestore só converte datas no primeiro nível.
 */

export const BUSINESS_PAGE_KINDS = [
  'empresa',
  'servico',
  'profissional',
  'autonomo',
  'produtor',
  'representante',
  'orgao',
  'instituicao',
] as const;
export type BusinessPageKind = (typeof BUSINESS_PAGE_KINDS)[number];

export const BUSINESS_PAGE_KIND_LABELS: Record<BusinessPageKind, string> = {
  empresa: 'Comércio ou empresa',
  servico: 'Serviço',
  profissional: 'Profissional liberal',
  autonomo: 'Autônomo ou MEI',
  produtor: 'Produtor rural',
  representante: 'Representante comercial',
  orgao: 'Órgão público',
  instituicao: 'Instituição',
};

/** Tipos sem loja, preço nem benefício (órgão público e instituição). */
export function isPublicKind(kind: BusinessPageKind): boolean {
  return kind === 'orgao' || kind === 'instituicao';
}

export interface BusinessPortfolioItem {
  id: string;
  tipo: 'foto' | 'video';
  url: string;
  titulo: string;
  descricao: string | null;
  ano: string | null;
}

export interface BusinessRegistration {
  id: string;
  /** Ex.: "CNPJ", "CREA-GO", "Alvará", "ISO 9001", "Revenda autorizada". */
  tipo: string;
  descricao: string;
}

export interface BusinessTeamMember {
  id: string;
  nome: string;
  funcao: string;
}

export interface BusinessProduct {
  id: string;
  nome: string;
  descricao: string | null;
  /** `null` = sob orçamento. */
  preco: number | null;
  publicado: boolean;
}

export interface BusinessUnit {
  id: string;
  nome: string;
  endereco: string | null;
}

export interface BusinessBenefit {
  percentual: number | null;
  condicao: string | null;
  texto: string | null;
}

export interface BusinessPage extends BaseEntity {
  tipo: BusinessPageKind;
  nome: string;
  categoria: string | null;
  /** Sigla da UF (IBGE). Opcional para páginas criadas antes da lista. */
  uf?: string | null;
  cidade: string | null;
  endereco: string | null;
  telefone: string | null;
  whatsapp: string | null;
  email: string | null;
  site: string | null;
  instagram: string | null;
  facebook: string | null;
  linkedin: string | null;
  horario: string | null;
  /** Vitrine: Sobre. */
  sobre: string | null;
  fundacao: number | null;
  missao: string | null;
  diferenciais: string | null;
  regioesAtendidas: string | null;
  /** Forma principal de dizer o que a empresa oferece; entra na busca. */
  linhaFornecimento: string | null;
  cnpj: string | null;
  razaoSocial: string | null;
  logoUrl: string | null;
  catalogoUrl: string | null;
  catalogoNome: string | null;
  portfolio: BusinessPortfolioItem[];
  registros: BusinessRegistration[];
  equipe: BusinessTeamMember[];
  produtos: BusinessProduct[];
  unidades: BusinessUnit[];
  beneficio: BusinessBenefit | null;
  /** Nome de quem fez a última alteração, para "Atualizada por". */
  atualizadaPorNome: string | null;
  criadaPorMemberId: string | null;
}

export const ACTIVITY_ROLES = [
  'dono',
  'empregado',
  'servidor',
  'professor',
  'liberal',
  'autonomo',
  'produtor',
  'representante',
  'voluntario',
  'familia',
  'estudante',
  'aposentado',
] as const;
export type ActivityRole = (typeof ACTIVITY_ROLES)[number];

export const ACTIVITY_ROLE_LABELS: Record<ActivityRole, string> = {
  dono: 'Dono ou sócio',
  empregado: 'Empregado',
  servidor: 'Servidor público',
  professor: 'Professor ou instrutor',
  liberal: 'Profissional liberal',
  autonomo: 'Autônomo ou MEI',
  produtor: 'Produtor rural',
  representante: 'Representante',
  voluntario: 'Voluntário ou dirigente',
  familia: 'Negócio da família',
  estudante: 'Estudante ou estagiário',
  aposentado: 'Aposentado',
};

export const LOCATION_KINDS = ['empresa', 'consultorio', 'publico', 'online', 'domicilio'] as const;
export type LocationKind = (typeof LOCATION_KINDS)[number];
export const LOCATION_KIND_LABELS: Record<LocationKind, string> = {
  empresa: 'Hospital, clínica ou empresa',
  consultorio: 'Consultório ou escritório próprio',
  publico: 'Posto ou unidade pública',
  online: 'Home office ou online',
  domicilio: 'A domicílio',
};

export interface BusinessActivityLocation {
  id: string;
  nome: string;
  /** Página do local no Business, quando existe (hospital, clínica, órgão). */
  pageId: string | null;
  tipo: LocationKind;
  regime: 'particular' | 'publico';
  dias: string | null;
  horario: string | null;
  telefoneAgendamento: string | null;
  convenios: string | null;
}

/** "Minhas atividades": o vínculo do Irmão com uma página ou ocupação. */
export interface BusinessActivity extends BaseEntity {
  memberId: string;
  pageId: string | null;
  como: ActivityRole;
  /** "O que você faz?" em texto (ex.: "Professor universitário"). */
  ocupacao: string;
  ocupacaoCbo: string | null;
  funcao: string | null;
  setor: string | null;
  unidadeId: string | null;
  locais: BusinessActivityLocation[];
  registroProfissional: string | null;
  especialidades: string | null;
  convenios: string | null;
  /** Negócio da família: quem da família toca o negócio. */
  familiarNome: string | null;
  telefonePessoalVisivel: boolean;
  inicio: string | null;
  /** Preenchido quando o vínculo terminou ("Mudei de trabalho"): vira histórico. */
  fim: string | null;
  encerrada: boolean;
  cadastradaPelaAdministracao: boolean;
  aceiteRegrasEm: Date | null;
}

export const JOB_MODES = ['presencial', 'hibrido', 'remoto'] as const;
export type JobMode = (typeof JOB_MODES)[number];
export const JOB_TYPES = ['efetivo', 'temporario', 'estagio', 'freelance', 'outro'] as const;
export type JobType = (typeof JOB_TYPES)[number];
export const JOB_MODE_LABELS: Record<JobMode, string> = {
  presencial: 'Presencial',
  hibrido: 'Híbrido',
  remoto: 'Remoto',
};
export const JOB_TYPE_LABELS: Record<JobType, string> = {
  efetivo: 'Efetivo',
  temporario: 'Temporário',
  estagio: 'Estágio',
  freelance: 'Freelance',
  outro: 'Outro',
};

export interface BusinessJob extends BaseEntity {
  pageId: string | null;
  empresaNome: string;
  titulo: string;
  uf?: string | null;
  cidade: string | null;
  modalidade: JobMode;
  tipoVaga: JobType;
  area: string | null;
  descricao: string;
  requisitos: string | null;
  faixaSalarial: string | null;
  prazo: Date;
  candidaturaPortal: boolean;
  candidaturaLink: string | null;
  candidaturaEmail: string | null;
  candidaturaWhatsapp: string | null;
  candidaturaOutro: string | null;
  aceitaIndicados: boolean;
  publicadaPorMemberId: string;
  encerradaEm: Date | null;
}

export interface BusinessApplication extends BaseEntity {
  jobId: string;
  resumeId: string;
  /** Irmão que enviou (ele mesmo ou o indicado dele). */
  memberId: string;
  mensagem: string | null;
}

export const AVAILABILITY = ['nao', 'aberto', 'disponivel'] as const;
export type Availability = (typeof AVAILABILITY)[number];
export const AVAILABILITY_LABELS: Record<Availability, string> = {
  nao: 'Não estou buscando',
  aberto: 'Aberto a oportunidades',
  disponivel: 'Disponível para trabalho',
};

export interface ResumeEducation {
  id: string;
  nivel: string;
  curso: string;
  instituicao: string;
  ano: string | null;
}
export interface ResumeCourse {
  id: string;
  curso: string;
  instituicao: string | null;
  cargaHoraria: string | null;
  ano: string | null;
}
export interface ResumeExperience {
  id: string;
  organizacao: string;
  cargo: string;
  inicio: string | null;
  fim: string | null;
  descricao: string | null;
  pageId: string | null;
}
export interface ResumeLanguage {
  id: string;
  idioma: string;
  nivel: string;
}
export interface ResumeProduction {
  id: string;
  descricao: string;
  ano: string | null;
}

/**
 * Currículo do Irmão ou de um indicado dele. No currículo do Irmão, formações,
 * certificados, empregos, aptidões, resumo e Lattes vêm do perfil (cadastro
 * único, 30/12/2026); os campos daqui guardam só o que ainda não foi passado
 * para lá. O indicado não tem perfil e continua com todos os campos.
 */
export interface BusinessResume extends BaseEntity {
  ownerMemberId: string;
  tipo: 'irmao' | 'indicado';
  indicadoNome: string | null;
  indicadoParentesco: string | null;
  autorizacaoConfirmadaEm: Date | null;
  /** Indicados vencem em 90 dias; o Irmão renova. */
  venceEm: Date | null;
  titulo: string | null;
  resumo: string | null;
  disponibilidade: Availability;
  /** `irmaos`: todos os Irmãos veem; `recrutadores`: só quem publica vagas. */
  visibilidadeDisponibilidade: 'irmaos' | 'recrutadores';
  areasInteresse: string | null;
  cidadesInteresse: string | null;
  modalidadeInteresse: string | null;
  formacao: ResumeEducation[];
  complementar: ResumeCourse[];
  atuacao: ResumeExperience[];
  idiomas: ResumeLanguage[];
  areas: string[];
  aptidoes: string[];
  producoes: ResumeProduction[];
  infoAdicionais: string | null;
  lattesUrl: string | null;
  arquivoUrl: string | null;
  arquivoNome: string | null;
  /**
   * Escolha do Irmão: o currículo mostra os dados profissionais do perfil a
   * todo Irmão logado. Ausente = vale a Privacidade do perfil.
   */
  usaDadosDoPerfil?: boolean;
}

export interface BusinessReport extends BaseEntity {
  alvoTipo: 'pagina' | 'vaga' | 'curriculo';
  alvoId: string;
  motivo: string;
  memberId: string;
  resolvidaEm: Date | null;
}

export interface BusinessCategory extends BaseEntity {
  nome: string;
  criadaPorMemberId: string | null;
}

/** Totais mensais por página. Nunca guarda quem visitou. */
export interface BusinessMonthlyStats {
  pageId: string;
  mes: string;
  visitas: number;
  mensagens: number;
  whatsapp: number;
  beneficios: number;
  usos: number;
}
export type BusinessStatKey = 'visitas' | 'mensagens' | 'whatsapp' | 'beneficios' | 'usos';

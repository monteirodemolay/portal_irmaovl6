import type {
  AffiliationAbrangenciaKey,
  AreaAtuacaoKey,
  BusinessPublicationStatus,
  EducationLevelKey,
  FormaAtendimentoKey,
} from '@vl6/shared';
import type { BaseEntity } from '../../../shared/base-entity';

export interface CentralBusinessEntry {
  id: string;
  nomeEmpresa: string;
  segmento: string | null;
  cargo: string | null;
  descricao: string | null;
  cidade: string | null;
  telefoneComercial: string | null;
  siteUrl: string | null;
  cnpj: string | null;
  logoUrl: string | null;
  produtosServicos: string[];
  whatsappComercial: string | null;
  emailComercial: string | null;
  instagramComercial: string | null;
  formasAtendimento: FormaAtendimentoKey[];
  horarioFuncionamento: string | null;
  ofereceDescontoIrmaos: boolean;
  descontoDescricao: string | null;
  /**
   * Marca esta empresa/negócio como o "Principal" entre os cadastrados —
   * preferência de exibição do próprio Irmão (aparece em destaque no
   * cabeçalho do perfil), nunca participa da revisão da Administração.
   * Opcional/aditivo — ausente/`undefined` equivale a `false`; no máximo
   * uma entrada é Principal por vez (reforçado na tela de edição).
   */
  principal?: boolean;
  /**
   * Controla se esta entrada participa do Diretório de Negócios &amp; Serviços
   * e da moderação da Administração. Ausente/`false` (default): entrada
   * "só contato" — existe pra registro pessoal e pareamento por CNPJ
   * (`FindColleaguesByCnpjUseCase`), nunca entra em
   * `reconcileNegociosStatus`, fica sempre `status: 'nao_divulgado'`.
   * `true`: fluxo de moderação de sempre (`pending_review` → `published`).
   */
  divulgar?: boolean;
  /**
   * Nunca vem do formulário do Irmão — sempre computado por
   * `UpdateCentralProfileUseCase` (novo/alterado vira `pending_review`) ou
   * por `ReviewBusinessSubmissionUseCase` (decisão da Administração).
   */
  status: BusinessPublicationStatus;
  /** Data da última alteração de conteúdo OU decisão de revisão, o que for mais recente. */
  updatedAt: Date;
}

/**
 * Vínculo com Associação, Instituição ou organização sem fins lucrativos —
 * nacional ou internacional. Sem moderação da Administração (não é canal
 * comercial, mesmo espírito de `competencias`/`servicos`/`externalLinks`: o
 * Irmão é responsável pelo que declara), por isso sem `status`/`updatedAt`
 * por entrada — nada a reconciliar.
 */
export interface CentralAffiliationEntry {
  id: string;
  nomeInstituicao: string;
  /** Papel do Irmão na instituição — texto curto livre (ex.: "Membro", "Diretor"). */
  papel: string | null;
  abrangencia: AffiliationAbrangenciaKey | null;
  /** Mais relevante quando `abrangencia === 'internacional'`, mas sempre disponível. */
  pais: string | null;
  descricao: string | null;
  siteUrl: string | null;
  instagram: string | null;
  /** Opcional — sobe pro Blob igual `CentralBusinessEntry.logoUrl`, nunca obrigatório. */
  logoUrl: string | null;
}

/**
 * Um período de trabalho numa empresa — "Histórico Profissional" (currículo
 * simplificado) no perfil do Irmão. `atual: true` = ainda trabalha lá
 * (`dataFim` sempre `null` nesse caso). Sem moderação da Administração,
 * mesmo espírito de `CentralAffiliationEntry` — o Irmão é responsável pelo
 * que declara; a Administração pode corrigir dados equivocados via cadastro
 * assistido, mas nunca aprova/rejeita entradas.
 */
export interface CentralEmploymentEntry {
  id: string;
  empresa: string;
  cargo: string | null;
  dataInicio: Date | null;
  dataFim: Date | null;
  /** `true` = só o ano é conhecido (não exibir o mês). */
  inicioSemMes?: boolean;
  fimSemMes?: boolean;
  atual: boolean;
  descricao: string | null;
  /** Página da empresa no VL6 Business, quando ligada (30/12/2026). */
  pageId?: string | null;
}

/**
 * Um período de formação acadêmica — "Formação Acadêmica" (currículo
 * educacional) no perfil do Irmão. `atual: true` = ainda cursando
 * (`dataFim` sempre `null` nesse caso). Sem moderação da Administração,
 * mesmo espírito de `CentralEmploymentEntry` — o Irmão é responsável pelo
 * que declara.
 */
export interface CentralEducationEntry {
  id: string;
  /** `null` = não informado; só a instituição é obrigatória. */
  nivel: EducationLevelKey | null;
  instituicao: string;
  curso: string | null;
  dataInicio: Date | null;
  dataFim: Date | null;
  /** `true` = só o ano é conhecido (não exibir o mês). */
  inicioSemMes?: boolean;
  fimSemMes?: boolean;
  atual: boolean;
  nota?: string | null;
  atividades?: string | null;
  descricao: string | null;
}

/** Licença ou certificado declarado pelo Irmão, no modelo do LinkedIn (30/12/2026). */
export interface CentralCertificateEntry {
  id: string;
  nome: string;
  organizacao: string | null;
  cargaHoraria?: string | null;
  dataEmissao: Date | null;
  emissaoSemMes?: boolean;
  dataValidade: Date | null;
  validadeSemMes?: boolean;
  credencialId: string | null;
  credencialUrl: string | null;
}

export interface CentralExternalLinks {
  whatsapp: string | null;
  instagram: string | null;
  facebook: string | null;
  linkedin: string | null;
  lattes: string | null;
  site: string | null;
}

/**
 * Complemento opcional e voluntário do cadastro de Irmão — Central dos
 * Irmãos VL6 (docs/architecture). 1:1 com `Member` por `memberId`, entidade
 * separada (não subobjeto de `Member`) de propósito: mantém `member:*`
 * (RBAC do cadastro administrativo) e `memberCentral:*` (RBAC do
 * autoatendimento voluntário) em domínios de permissão distintos — um
 * Administrador editando o cadastro básico via `UpdateMemberUseCase` nunca
 * toca nestes campos. Todo campo nasce nulo/vazio: cadastrar aqui nunca
 * implica publicar (ver `PublicationSettings`, que controla visibilidade).
 * Contatos (telefone/WhatsApp/e-mail) não duplicam `Member` — a Central só
 * controla se cada um é exibido a terceiros.
 */
export interface MemberCentralProfile extends BaseEntity {
  memberId: string;

  apresentacao: string | null;

  interesses: string | null;
  cidadeExibicao: string | null;

  /** Taxonomia fechada (`AREA_ATUACAO_KEYS`) — `null` = não informado. */
  areaAtuacao: AreaAtuacaoKey | null;
  /** Texto livre, só usado quando `areaAtuacao === 'outra'`. */
  areaAtuacaoOutra: string | null;
  /** Chave da taxonomia fechada `ESPECIALIZACAO_BY_AREA[areaAtuacao]` (`@vl6/shared`) — dependente da área selecionada. `null` = não informado. */
  especializacao: string | null;
  /** Texto livre, só usado quando `especializacao === 'outra'`. Mesmo padrão de `areaAtuacaoOutra`. */
  especializacaoOutra: string | null;
  formacao: string | null;
  resumoProfissional: string | null;

  negocios: CentralBusinessEntry[];

  /** "Histórico Profissional" — máx. 50 (`memberCentralProfileSchema`). */
  historicoProfissional: CentralEmploymentEntry[];

  /** "Formação Acadêmica" — máx. 50 (`memberCentralProfileSchema`). */
  formacaoAcademica: CentralEducationEntry[];

  /** "Licenças e certificados" — ausente em cadastro anterior a 30/12/2026. */
  certificados?: CentralCertificateEntry[];

  /** Competências: máx. 30; serviços: máx. 10 (`memberCentralProfileSchema`). */
  competencias: string[];
  servicos: string[];

  /** Vínculos com Associações/Instituições/organizações sem fins lucrativos — sem moderação. */
  afiliacoes: CentralAffiliationEntry[];

  lojasVisitadas: string | null;
  interessesMaconicos: string | null;

  externalLinks: CentralExternalLinks;
}

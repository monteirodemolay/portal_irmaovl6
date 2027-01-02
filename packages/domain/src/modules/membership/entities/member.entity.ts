import type { MaritalStatus, MemberDegree, MemberSituationStatus } from '@vl6/shared';
import type { BaseEntity } from '../../../shared/base-entity';
import type { Address } from '../../../shared/address';

export interface SocialLinks {
  instagram: string | null;
  facebook: string | null;
  linkedin: string | null;
}

/**
 * Filho(a) do Irmão, pra fins de lembrete de aniversário — sem data completa
 * (a fonte institucional, quando existe, só traz dia/mês, nunca o ano). É o
 * registro único do filho para aniversários e perfil (documento 41); a ficha em
 * Família e Legado é opcional e guarda foto, história e laços.
 */
export interface MemberChild {
  id: string;
  nome: string;
  aniversarioDia: number;
  aniversarioMes: number;
  /**
   * WhatsApp do filho, opcional (19/12/2026): preenchido pelo Irmão em
   * Editar perfil ou pelo Chanceler ao enviar os parabéns. Usado só para a
   * Loja enviar a mensagem de aniversário; não aparece para outros Irmãos.
   */
  whatsapp?: string | null;
  /** Sexo do filho (19/12/2026): `M` filho, `F` filha, `null` sem informação. */
  sexo?: 'M' | 'F' | null;
  /** Ficha dele em Família e Legado, quando há: nome e nascimento andam juntos (documento 41). */
  familyPersonId?: string;
}

/** Cadastro de Irmão — docs/architecture/03-modelo-dados.md. */
export interface Member extends BaseEntity {
  userId: string | null;
  nomeCompleto: string;
  fotoUrl: string | null;
  /** Opcional no cadastro — Irmãos importados em massa podem não ter e-mail ainda; ver `ClaimMemberAccountUseCase`. */
  email: string | null;
  telefone: string | null;
  whatsapp: string | null;
  endereco: Address | null;
  dataNascimento: Date | null;
  /**
   * Fallback de dia/mês do próprio aniversário do Irmão, usado só quando
   * `dataNascimento` é `null` (fonte institucional que não traz o ano) —
   * mesmo papel de `conjugeAniversarioDia`/`conjugeAniversarioMes` abaixo,
   * só que pro próprio Irmão. Campo aditivo opcional — cadastros já
   * existentes não precisam ser migrados pra ganhar `undefined`/`null`
   * aqui. Nunca usado pra calcular idade.
   */
  aniversarioDia?: number | null;
  aniversarioMes?: number | null;
  dataIniciacao: Date | null;
  dataElevacao: Date | null;
  dataExaltacao: Date | null;
  /**
   * Loja em que o Irmão foi iniciado, só para quem veio de outra Loja
   * (30/12/2026). Vazio significa que iniciou na nossa. Campos aditivos
   * opcionais, ver `cerimoniasForaDaLoja`.
   */
  lojaIniciacao?: string | null;
  lojaIniciacaoOriente?: string | null;
  lojaIniciacaoPotencia?: string | null;
  /** Data de ingresso (filiação) na nossa Loja, para quem veio de outra. */
  dataIngressoLoja?: Date | null;
  /** Grau em que o Irmão chegou à nossa Loja. */
  grauIngresso?: MemberDegree | null;
  /** Identificador único do Irmão na Loja. */
  cim: string | null;
  grau: MemberDegree;
  cargoAtualId: string | null;
  /** Espelho do registro vigente de `MemberSituationRecord` — nunca editar direto, sempre via `RegisterMemberSituationUseCase`. */
  situacao: MemberSituationStatus;
  /**
   * Espelho de `MemberSituationRecord.dataInicio` do registro vigente
   * quando `situacao === 'falecido'` — mesmo padrão de `situacao` acima,
   * mantido por `RegisterMemberSituationUseCase`, nunca editado direto.
   * `null` em qualquer outra situação.
   */
  dataFalecimento: Date | null;
  /**
   * Mensagem de homenagem exibida na página In Memoriam do perfil público —
   * só existe quando `situacao === 'falecido'`, e só o Administrador edita
   * (`UpdateMemberMemorialMessageUseCase`, `member:update`). Distinta de
   * `biografia` (escrita pelo próprio Irmão em vida).
   */
  mensagemHomenagem: string | null;
  lojaId: string;
  potencia: string;
  profissao: string | null;
  /**
   * VL6 Business: código da profissão na Classificação Brasileira de
   * Ocupações (ex.: "2410-05"), quando o Irmão escolheu da lista oficial.
   * `null` quando escolheu "Outra" e escreveu (a Administração liga depois).
   * Campo aditivo opcional, mesmo motivo de `aniversarioDia`.
   */
  profissaoCbo?: string | null;
  /** VL6 Business: em atividade, aposentado ou estudante. Sempre visível no perfil com a profissão. */
  situacaoProfissional?: 'ativo' | 'aposentado' | 'estudante' | null;
  empresa: string | null;
  estadoCivil: MaritalStatus | null;
  /** Só faz sentido quando `estadoCivil` implica cônjuge — ver `MARITAL_STATUSES_WITH_SPOUSE`. */
  conjugeNome: string | null;
  conjugeDataNascimento: Date | null;
  /**
   * Data completa do casamento, quando conhecida — só uso interno da
   * Secretaria (mesmo tratamento de `conjugeNome`/`conjugeDataNascimento`),
   * nunca aparece no Diretório. Campo aditivo opcional, mesmo motivo de
   * `aniversarioDia` acima.
   */
  dataCasamento?: Date | null;
  /**
   * Fallback de dia/mês do aniversário do cônjuge, usado só quando
   * `conjugeDataNascimento` é `null` (fonte institucional que não traz o
   * ano) — `ListUpcomingAnniversariesUseCase` prioriza a data completa
   * quando existe (o Irmão preencheu o ano em Meu Espaço) e só cai aqui pra
   * não perder o lembrete quando só o dia/mês são conhecidos. Nunca usado
   * pra calcular idade.
   */
  conjugeAniversarioDia: number | null;
  conjugeAniversarioMes: number | null;
  /** WhatsApp da cônjuge, opcional, mesmo uso de `MemberChild.whatsapp`. */
  conjugeWhatsapp?: string | null;
  /** Lembretes de aniversário dos filhos — ver `MemberChild`. */
  filhos: MemberChild[];
  /**
   * Escolha do Irmão (20/12/2026): mostrar a cunhada e os filhos aos outros
   * Irmãos no perfil. `undefined`/`null` vale "mostrar" (comportamento
   * anterior); só `false` esconde. A Administração sempre vê.
   */
  familiaVisivelIrmaos?: boolean | null;
  /**
   * @deprecated Nunca apareceu no Perfil público — que sempre usou
   * `MemberCentralProfile.apresentacao` (um texto voluntário separado,
   * editado pelo próprio Irmão em Meu Espaço). Mantido só pra não perder o
   * que já foi preenchido; nenhuma tela edita mais este campo.
   */
  biografia: string | null;
  /**
   * @deprecated Nunca apareceu no Perfil público — que sempre usou
   * `MemberCentralProfile.externalLinks` (um conjunto mais completo,
   * sujeito às permissões de privacidade). Mantido só pra não perder o que
   * já foi preenchido; nenhuma tela edita mais este campo (ver
   * `AssistedContentSections`, que edita `externalLinks` de verdade).
   */
  redesSociais: SocialLinks;
  observacoes: string | null;
  /**
   * Consentimento pra publicação EXTERNA (Instagram/WhatsApp) via Central de
   * Comunicação — distinto de `PublicationSettings.profilePublished`
   * (Diretório interno, módulo `central`). Opt-in, nunca opt-out.
   */
  autorizaDivulgacaoExterna: boolean;
  /**
   * Grau filosófico REAA (4 a 33) selecionado pelo próprio Irmão em
   * Editar Perfil. Só Mestre Maçom pode preencher (validado no servidor);
   * opcional e aditivo. Exibição somente com `mostrarGrauFilosofico`.
   */
  grauFilosofico?: number | null;
  mostrarGrauFilosofico?: boolean;
  /** Ajuste de enquadramento da foto de perfil (zoom e posição em %). */
  fotoAjuste?: { zoom: number; x: number; y: number } | null;
  /**
   * Dados que já passaram para o registro único (documento 41). Para eles, o
   * campo antigo fica só guardado: nenhuma tela o lê.
   */
  dadosUnificados?: string[];
  /** Cadastro técnico de conferência, invisível nas listas da Loja. */
  contaTeste?: boolean;
}

'use server';

import { revalidatePath } from 'next/cache';
import * as Sentry from '@sentry/nextjs';
import {
  memberCentralProfileSchema,
  publicationSettingsInputSchema,
  CENTRAL_CONSENT_TERM_VERSION,
  AREA_ATUACAO_KEYS,
  normalizeWhatsapp,
  normalizeInstagram,
  validateFacebookUrl,
  validateLinkedInUrl,
  validateLattesUrl,
  validateWebsiteUrl,
  errorToLogContext,
  logger,
  ESPECIALIZACAO_BY_AREA,
  type AreaAtuacaoKey,
  type CentralAffiliationEntryValues,
  type CentralBusinessEntryValues,
  type MemberCentralProfileValues,
  type PublicationSettingsInputValues,
} from '@vl6/shared';
import { createServerContainer } from '@vl6/infra';
import { invalidarSitePublico } from '@/lib/public-site/invalidar-site-publico';
import { requireSession } from '@/lib/auth/require-session';
import {
  lerPedidos,
  ligarEmpregosAoBusiness,
  passarCurriculoAoPerfil,
  vincularIrmaoAsEmpresas,
} from '@/lib/business/ligar-perfil';
import {
  uploadAffiliationLogo,
  uploadBusinessLogo,
  validateLogoFile,
} from '@/lib/central/business-logo-upload';
import { lookupCnpj, type CnpjLookupFailureReason } from '@/lib/central/cnpj-lookup';

/**
 * Busca sob demanda pro painel lateral de perfil (`MemberProfileProvider`) —
 * usado por qualquer ponto do Portal que só tem o `memberId` em mãos (ex.:
 * link "Ver perfil completo" a partir do Acervo VL6), sem precisar
 * pré-carregar o Diretório inteiro. Mesma checagem de permissão e DTO já
 * filtrado que `/irmaos/[memberId]` usa.
 */
export interface CentralActionState {
  error: string | null;
  success?: string | null;
}

export interface LookupBusinessCnpjResult {
  nomeEmpresa: string;
  cidade: string | null;
  error?: string;
}

/**
 * Atalho opcional do botão "Buscar CNPJ" em `EmpresaTab` — nunca obrigatório,
 * o Irmão pode sempre preencher "Nome da empresa" na mão. Chamada direto do
 * client (não é um `<form>` completo, é um clique isolado no meio do
 * preenchimento de um card de negócio ainda não salvo), por isso devolve o
 * resultado em vez de redirecionar/revalidar como as outras ações desta
 * tela.
 */
const CNPJ_LOOKUP_FAILURE_MESSAGES: Record<CnpjLookupFailureReason, string> = {
  invalid: 'CNPJ inválido — informe os 14 dígitos.',
  not_found: 'CNPJ não encontrado na Receita Federal. Confira os números ou preencha manualmente.',
  unavailable: 'Não foi possível consultar agora (serviço externo instável). Preencha manualmente.',
};

export async function lookupBusinessCnpjAction(cnpj: string): Promise<LookupBusinessCnpjResult> {
  await requireSession();

  const result = await lookupCnpj(cnpj);
  if ('reason' in result) {
    return { nomeEmpresa: '', cidade: null, error: CNPJ_LOOKUP_FAILURE_MESSAGES[result.reason] };
  }

  return result;
}

/**
 * Cada card do "Meu Espaço" é seu próprio `<form>` independente, cobrindo só
 * o subconjunto de campos que edita — nunca a Central/Privacidade inteiras.
 * `formData.has(key)` distingue "este campo não faz parte desta submissão"
 * (mantém o valor já gravado) de "campo presente e limpo pelo usuário"
 * (grava vazio/null) — assim cada card salva sozinho sem precisar espelhar
 * os demais campos em inputs escondidos. Para os grupos de toggles
 * (blocks/contacts/externalLinks), como `<input type="checkbox">`
 * desmarcado nunca aparece no FormData, cada card que edita um grupo
 * inteiro inclui um marcador `<grupo>.__present` — só assim dá pra
 * distinguir "toggle desmarcado" de "grupo nem faz parte deste card".
 */
function textOrCurrent(formData: FormData, key: string, current: string | null): string | null {
  if (!formData.has(key)) return current;
  const value = formData.get(key);
  return typeof value === 'string' && value.trim() ? value : null;
}

function jsonArrayOrCurrent<T>(formData: FormData, key: string, current: T[]): T[] {
  if (!formData.has(key)) return current;
  const raw = formData.get(key);
  if (typeof raw !== 'string' || !raw.trim()) return [];
  try {
    return JSON.parse(raw) as T[];
  } catch {
    return current;
  }
}

function parseExternalLink(
  formData: FormData,
  key: string,
  normalize: (value: string) => string | null,
  current: string | null,
): { value: string | null; invalid: boolean } {
  if (!formData.has(key)) return { value: current, invalid: false };
  const trimmed = String(formData.get(key) ?? '').trim();
  if (!trimmed) return { value: null, invalid: false };
  const normalized = normalize(trimmed);
  return { value: normalized, invalid: normalized === null };
}

/**
 * A logo é o único campo de negócio que não cabe no JSON de `negocios`
 * (é um `File`, não serializável) — por isso cada card do formulário manda
 * um `<input type="file">` à parte, nomeado `logo-<id>` (id estável do
 * negócio, o mesmo usado por `reconcileNegociosStatus`). Sem arquivo novo
 * selecionado, mantém o `logoUrl` que já veio no JSON (a empresa já tinha
 * logo, ou continua sem).
 */
async function withUploadedLogos(
  formData: FormData,
  negocios: CentralBusinessEntryValues[],
  tenantId: string,
  memberId: string,
): Promise<{ negocios: CentralBusinessEntryValues[]; error: string | null }> {
  const resolved: CentralBusinessEntryValues[] = [];
  for (const entry of negocios) {
    const file = formData.get(`logo-${entry.id}`);
    if (!(file instanceof File) || file.size === 0) {
      resolved.push(entry);
      continue;
    }
    const validationError = validateLogoFile(file);
    if (validationError) return { negocios, error: validationError };
    try {
      const logoUrl = await uploadBusinessLogo(file, tenantId, memberId, entry.id);
      resolved.push({ ...entry, logoUrl });
    } catch (error) {
      logger.error('Falha ao enviar logo de negócio para o storage', {
        route: 'updateCentralProfileAction',
        memberId,
        businessId: entry.id,
        ...errorToLogContext(error),
      });
      Sentry.captureException(error, { tags: { route: 'updateCentralProfileAction:logo' } });
      return { negocios, error: 'Não foi possível enviar a logo. Tente novamente em instantes.' };
    }
  }
  return { negocios: resolved, error: null };
}

/**
 * Mesma lógica de `withUploadedLogos`, aplicada às afiliações institucionais
 * — logo sempre opcional aqui (diferente de negócios, onde faz parte do
 * "cartão de divulgação"). Inputs de arquivo nomeados `logo-afiliacao-<id>`
 * (prefixo diferente de `logo-<id>` dos negócios, pra nunca colidir no mesmo
 * FormData).
 */
async function withUploadedAffiliationLogos(
  formData: FormData,
  afiliacoes: CentralAffiliationEntryValues[],
  tenantId: string,
  memberId: string,
): Promise<{ afiliacoes: CentralAffiliationEntryValues[]; error: string | null }> {
  const resolved: CentralAffiliationEntryValues[] = [];
  for (const entry of afiliacoes) {
    const file = formData.get(`logo-afiliacao-${entry.id}`);
    if (!(file instanceof File) || file.size === 0) {
      resolved.push(entry);
      continue;
    }
    const validationError = validateLogoFile(file);
    if (validationError) return { afiliacoes, error: validationError };
    try {
      const logoUrl = await uploadAffiliationLogo(file, tenantId, memberId, entry.id);
      resolved.push({ ...entry, logoUrl });
    } catch (error) {
      logger.error('Falha ao enviar logo de afiliação para o storage', {
        route: 'updateCentralProfileAction',
        memberId,
        affiliationId: entry.id,
        ...errorToLogContext(error),
      });
      Sentry.captureException(error, {
        tags: { route: 'updateCentralProfileAction:affiliationLogo' },
      });
      return { afiliacoes, error: 'Não foi possível enviar a logo. Tente novamente em instantes.' };
    }
  }
  return { afiliacoes: resolved, error: null };
}

export async function updateCentralProfileAction(
  _prevState: CentralActionState,
  formData: FormData,
): Promise<CentralActionState> {
  const session = await requireSession();
  const container = createServerContainer();

  const member = await container.repositories.member.findByUserId(
    session.authContext.tenantId,
    session.user.id,
  );
  if (!member) return { error: 'Cadastro de Irmão não encontrado.' };

  const current = await container.repositories.memberCentralProfile.findByMemberId(
    session.authContext.tenantId,
    member.id,
  );

  const negociosSubmitted = jsonArrayOrCurrent(formData, 'negocios', current?.negocios ?? []);
  const { negocios, error: logoError } = await withUploadedLogos(
    formData,
    negociosSubmitted,
    session.authContext.tenantId,
    member.id,
  );
  if (logoError) return { error: logoError };
  const historicoProfissional = jsonArrayOrCurrent(
    formData,
    'historicoProfissional',
    current?.historicoProfissional ?? [],
  );
  const formacaoAcademica = jsonArrayOrCurrent(
    formData,
    'formacaoAcademica',
    current?.formacaoAcademica ?? [],
  );
  const certificados = jsonArrayOrCurrent(formData, 'certificados', current?.certificados ?? []);
  const competencias = jsonArrayOrCurrent(formData, 'competencias', current?.competencias ?? []);
  const servicos = jsonArrayOrCurrent(formData, 'servicos', current?.servicos ?? []);

  const afiliacoesSubmitted = jsonArrayOrCurrent(formData, 'afiliacoes', current?.afiliacoes ?? []);
  const { afiliacoes: afiliacoesComLogo, error: affiliationLogoError } =
    await withUploadedAffiliationLogos(
      formData,
      afiliacoesSubmitted,
      session.authContext.tenantId,
      member.id,
    );
  if (affiliationLogoError) return { error: affiliationLogoError };
  // Instagram aceita @usuario/URL, mesmo padrão de `redes.instagram`; entrada
  // que não normaliza fica como o Irmão digitou (sem link clicável), nunca
  // bloqueia o salvamento das demais afiliações.
  const afiliacoes = afiliacoesComLogo.map((entry) => ({
    ...entry,
    instagram: entry.instagram ? (normalizeInstagram(entry.instagram) ?? entry.instagram) : null,
  }));

  let areaAtuacao: AreaAtuacaoKey | null = current?.areaAtuacao ?? null;
  if (formData.has('areaAtuacao')) {
    const raw = String(formData.get('areaAtuacao') || '');
    areaAtuacao = (AREA_ATUACAO_KEYS as readonly string[]).includes(raw)
      ? (raw as AreaAtuacaoKey)
      : null;
  }

  // Dependente de `areaAtuacao` — trocar a área no client já reseta o
  // valor selecionado (ver `ProfissionalTab`), então uma especialização que
  // não pertence mais à área submetida é sempre dado velho de uma
  // submissão anterior; melhor limpar aqui do que deixar o `.refine()` do
  // schema rejeitar a submissão inteira por causa de um campo que o client
  // já devia ter limpado.
  let especializacao: string | null = current?.especializacao ?? null;
  if (formData.has('especializacao')) {
    const raw = String(formData.get('especializacao') || '');
    const validas = areaAtuacao ? (ESPECIALIZACAO_BY_AREA[areaAtuacao] ?? []) : [];
    especializacao = validas.includes(raw) ? raw : null;
  }

  const whatsapp = parseExternalLink(
    formData,
    'linkWhatsapp',
    normalizeWhatsapp,
    current?.externalLinks.whatsapp ?? null,
  );
  const instagram = parseExternalLink(
    formData,
    'linkInstagram',
    normalizeInstagram,
    current?.externalLinks.instagram ?? null,
  );
  const facebook = parseExternalLink(
    formData,
    'linkFacebook',
    validateFacebookUrl,
    current?.externalLinks.facebook ?? null,
  );
  const linkedin = parseExternalLink(
    formData,
    'linkLinkedin',
    validateLinkedInUrl,
    current?.externalLinks.linkedin ?? null,
  );
  // Parte "Trabalho e formação" aberta já com o que estava só no currículo do
  // VL6 Business: ao salvar, tudo passa a morar no perfil.
  const curriculoId = String(formData.get('curriculoUnificado') || '');
  const achado = curriculoId
    ? await container.businessRepositories.resumes.findById(curriculoId)
    : null;
  const curriculo =
    achado &&
    achado.ownerMemberId === member.id &&
    achado.tipo === 'irmao' &&
    achado.tenantId === session.authContext.tenantId
      ? achado
      : null;
  const lattes = parseExternalLink(
    formData,
    'linkLattes',
    validateLattesUrl,
    current?.externalLinks.lattes ?? null,
  );
  const site = parseExternalLink(
    formData,
    'linkSite',
    validateWebsiteUrl,
    current?.externalLinks.site ?? null,
  );

  if (!lattes.value && !lattes.invalid && !formData.has('linkLattes') && curriculo?.lattesUrl) {
    const doCurriculo = validateLattesUrl(curriculo.lattesUrl);
    if (doCurriculo) lattes.value = doCurriculo;
  }

  if (whatsapp.invalid) return { error: 'WhatsApp inválido — informe um número válido.' };
  if (instagram.invalid)
    return { error: 'Instagram inválido — informe @usuario ou a URL do perfil.' };
  if (facebook.invalid) return { error: 'Link do Facebook inválido — precisa ser facebook.com.' };
  if (linkedin.invalid) return { error: 'Link do LinkedIn inválido — precisa ser linkedin.com.' };
  if (lattes.invalid) return { error: 'Link do Lattes inválido — precisa ser lattes.cnpq.br.' };
  if (site.invalid) return { error: 'Site inválido — use uma URL HTTPS completa.' };

  let input: MemberCentralProfileValues;
  try {
    input = memberCentralProfileSchema.parse({
      apresentacao: textOrCurrent(formData, 'apresentacao', current?.apresentacao ?? null),
      interesses: textOrCurrent(formData, 'interesses', current?.interesses ?? null),
      cidadeExibicao: textOrCurrent(formData, 'cidadeExibicao', current?.cidadeExibicao ?? null),
      areaAtuacao,
      areaAtuacaoOutra: textOrCurrent(
        formData,
        'areaAtuacaoOutra',
        current?.areaAtuacaoOutra ?? null,
      ),
      especializacao,
      especializacaoOutra: textOrCurrent(
        formData,
        'especializacaoOutra',
        current?.especializacaoOutra ?? null,
      ),
      formacao: textOrCurrent(formData, 'formacao', current?.formacao ?? null),
      resumoProfissional: textOrCurrent(
        formData,
        'resumoProfissional',
        current?.resumoProfissional ?? null,
      ),
      negocios,
      historicoProfissional,
      formacaoAcademica,
      certificados,
      competencias,
      servicos,
      afiliacoes,
      lojasVisitadas: textOrCurrent(formData, 'lojasVisitadas', current?.lojasVisitadas ?? null),
      interessesMaconicos: textOrCurrent(
        formData,
        'interessesMaconicos',
        current?.interessesMaconicos ?? null,
      ),
      externalLinks: {
        whatsapp: whatsapp.value,
        instagram: instagram.value,
        facebook: facebook.value,
        linkedin: linkedin.value,
        lattes: lattes.value,
        site: site.value,
      },
    });
  } catch {
    return { error: 'Dados inválidos. Verifique os campos preenchidos.' };
  }

  const pedidos = lerPedidos(historicoProfissional);
  const dono = { memberId: member.id, nome: member.nomeCompleto };
  try {
    input.historicoProfissional = await ligarEmpregosAoBusiness({
      container,
      authContext: session.authContext,
      dono,
      empregos: input.historicoProfissional,
      pedidos,
    });
  } catch (error) {
    logger.error('Falha ao ligar emprego do perfil ao VL6 Business', {
      route: 'updateCentralProfileAction',
      memberId: member.id,
      ...errorToLogContext(error),
    });
    Sentry.captureException(error, { tags: { route: 'updateCentralProfileAction:business' } });
    return { error: 'Não foi possível criar a página no VL6 Business. Tente novamente.' };
  }

  const result = await container.useCases.updateCentralProfile.execute(session.authContext, input);
  if (!result.ok) {
    return { error: result.error.message };
  }

  let avisoDoVinculo: string | null = null;
  try {
    const criados = await vincularIrmaoAsEmpresas({
      container,
      authContext: session.authContext,
      actor: dono,
      memberId: member.id,
      profissao: member.profissao,
      empregos: input.historicoProfissional,
      pedidos,
    });
    if (criados > 0) avisoDoVinculo = 'Você já aparece na página da empresa no VL6 Business.';
  } catch (error) {
    logger.error('Falha ao incluir o Irmão na página da empresa', {
      route: 'updateCentralProfileAction',
      memberId: member.id,
      ...errorToLogContext(error),
    });
    Sentry.captureException(error, { tags: { route: 'updateCentralProfileAction:vinculo' } });
    avisoDoVinculo =
      'Não foi possível incluir seu nome na página da empresa. Tente de novo pela canetinha.';
  }

  if (curriculo) {
    try {
      await passarCurriculoAoPerfil({
        container,
        authContext: session.authContext,
        dono,
        curriculo,
        mostrarPerfil: formData.get('curriculoMostraPerfil') === 'on',
        lattesNoPerfil: Boolean(input.externalLinks.lattes),
      });
    } catch (error) {
      // O perfil já está salvo; o que sobrou no currículo é igual e não se repete na tela.
      logger.error('Falha ao passar o currículo do VL6 Business para o perfil', {
        route: 'updateCentralProfileAction',
        memberId: member.id,
        ...errorToLogContext(error),
      });
      Sentry.captureException(error, { tags: { route: 'updateCentralProfileAction:curriculo' } });
    }
  }
  // O Instagram do Venerável aparece no Site; só a troca dele relê as Gestões.
  if (input.externalLinks.instagram !== (current?.externalLinks.instagram ?? null)) {
    invalidarSitePublico('gestoes');
  }
  revalidatePath('/business', 'layout');

  revalidatePath('/irmaos', 'layout');
  revalidatePath('/admin/novo/teste-irmao', 'layout');
  return {
    error: null,
    success: ['Alterações salvas com sucesso.', avisoDoVinculo].filter(Boolean).join(' '),
  };
}

export async function updatePublicationSettingsAction(
  _prevState: CentralActionState,
  formData: FormData,
): Promise<CentralActionState> {
  const session = await requireSession();
  const container = createServerContainer();

  const member = await container.repositories.member.findByUserId(
    session.authContext.tenantId,
    session.user.id,
  );
  if (!member) return { error: 'Cadastro de Irmão não encontrado.' };

  const current = await container.repositories.publicationSettings.findByMemberId(
    session.authContext.tenantId,
    member.id,
  );

  const blocksIncluded = formData.has('blocks.__present');
  const contactsIncluded = formData.has('contacts.__present');
  const linksIncluded = formData.has('externalLinks.__present');

  const bool = (key: string, included: boolean, currentValue: boolean) =>
    included ? formData.get(key) === 'on' : currentValue;

  let input: PublicationSettingsInputValues;
  try {
    input = publicationSettingsInputSchema.parse({
      blocks: {
        apresentacao: bool(
          'blocks.apresentacao',
          blocksIncluded,
          current?.blocks.apresentacao ?? false,
        ),
        informacoesPessoais: bool(
          'blocks.informacoesPessoais',
          blocksIncluded,
          current?.blocks.informacoesPessoais ?? false,
        ),
        profissional: bool(
          'blocks.profissional',
          blocksIncluded,
          current?.blocks.profissional ?? false,
        ),
        empresa: bool('blocks.empresa', blocksIncluded, current?.blocks.empresa ?? false),
        informacoesMaconicas: bool(
          'blocks.informacoesMaconicas',
          blocksIncluded,
          current?.blocks.informacoesMaconicas ?? false,
        ),
        competencias: bool(
          'blocks.competencias',
          blocksIncluded,
          current?.blocks.competencias ?? false,
        ),
        servicos: bool('blocks.servicos', blocksIncluded, current?.blocks.servicos ?? false),
        afiliacoes: bool('blocks.afiliacoes', blocksIncluded, current?.blocks.afiliacoes ?? false),
        endereco: bool('blocks.endereco', blocksIncluded, current?.blocks.endereco ?? false),
        memoriaFotografica: bool(
          'blocks.memoriaFotografica',
          blocksIncluded,
          current?.blocks.memoriaFotografica ?? false,
        ),
      },
      contacts: {
        telefone: bool('contacts.telefone', contactsIncluded, current?.contacts.telefone ?? false),
        whatsapp: bool('contacts.whatsapp', contactsIncluded, current?.contacts.whatsapp ?? false),
        email: bool('contacts.email', contactsIncluded, current?.contacts.email ?? false),
      },
      externalLinks: {
        whatsapp: bool(
          'externalLinks.whatsapp',
          linksIncluded,
          current?.externalLinks.whatsapp ?? false,
        ),
        instagram: bool(
          'externalLinks.instagram',
          linksIncluded,
          current?.externalLinks.instagram ?? false,
        ),
        facebook: bool(
          'externalLinks.facebook',
          linksIncluded,
          current?.externalLinks.facebook ?? false,
        ),
        linkedin: bool(
          'externalLinks.linkedin',
          linksIncluded,
          current?.externalLinks.linkedin ?? false,
        ),
        lattes: bool('externalLinks.lattes', linksIncluded, current?.externalLinks.lattes ?? false),
        site: bool('externalLinks.site', linksIncluded, current?.externalLinks.site ?? false),
      },
    });
  } catch {
    return { error: 'Dados de privacidade inválidos.' };
  }

  const result = await container.useCases.updatePublicationSettings.execute(
    session.authContext,
    input,
    CENTRAL_CONSENT_TERM_VERSION,
  );
  if (!result.ok) {
    return { error: result.error.message };
  }

  if (input.externalLinks.instagram !== (current?.externalLinks.instagram ?? true)) {
    invalidarSitePublico('gestoes');
  }

  revalidatePath('/irmaos', 'layout');
  revalidatePath('/admin/novo/teste-irmao', 'layout');
  return { error: null, success: 'Alterações salvas com sucesso.' };
}

export async function withdrawFromDirectoryAction(): Promise<void> {
  const session = await requireSession();
  const container = createServerContainer();
  const result = await container.useCases.withdrawFromDirectory.execute(session.authContext);
  if (!result.ok) {
    throw new Error(result.error.message);
  }

  revalidatePath('/irmaos', 'layout');
  revalidatePath('/admin/novo/teste-irmao', 'layout');
}

export async function suspendCentralProfileAction(memberId: string, motivo: string): Promise<void> {
  const session = await requireSession();
  const container = createServerContainer();
  const result = await container.useCases.suspendCentralProfile.execute(
    session.authContext,
    memberId,
    motivo,
  );
  if (!result.ok) {
    throw new Error(result.error.message);
  }

  revalidatePath('/irmaos', 'layout');
  revalidatePath('/admin/novo/teste-irmao', 'layout');
}

export async function reactivateCentralProfileAction(memberId: string): Promise<void> {
  const session = await requireSession();
  const container = createServerContainer();
  const result = await container.useCases.reactivateCentralProfile.execute(
    session.authContext,
    memberId,
  );
  if (!result.ok) {
    throw new Error(result.error.message);
  }

  revalidatePath('/irmaos', 'layout');
  revalidatePath('/admin/novo/teste-irmao', 'layout');
}

export interface ColleagueByCnpjResult {
  memberId: string;
  nomeCompleto: string;
  fotoUrl: string | null;
  cargo: string | null;
}

/**
 * "Outros Irmãos nesta empresa" — automático a partir do CNPJ já digitado
 * num negócio, sem busca manual por nome (nome de empresa varia demais;
 * CNPJ é exato). Não exige `divulgar`/`published` — achar colega de
 * trabalho é institucional/prático, não uma decisão editorial.
 */
export async function findColleaguesByCnpjAction(cnpj: string): Promise<ColleagueByCnpjResult[]> {
  const session = await requireSession();
  const container = createServerContainer();
  const ownMember = await container.repositories.member.findByUserId(
    session.authContext.tenantId,
    session.user.id,
  );
  if (!ownMember) return [];

  const result = await container.useCases.findColleaguesByCnpj.execute(
    session.authContext,
    cnpj,
    ownMember.id,
  );
  return result.ok ? result.value : [];
}

export interface MigrateMemberEmpresaToNegociosRowResult {
  memberId: string;
  nomeCompleto: string;
  empresaMigrada: string | null;
  acao: 'criado' | 'ja_existia_negocio_com_mesmo_nome' | 'sem_empresa_preenchida';
}

export async function reviewBusinessSubmissionAction(
  memberId: string,
  businessId: string,
  decision: 'approve' | 'reject' | 'suspend',
): Promise<void> {
  const session = await requireSession();
  const container = createServerContainer();
  const result = await container.useCases.reviewBusinessSubmission.execute(
    session.authContext,
    memberId,
    businessId,
    decision,
  );
  if (!result.ok) {
    throw new Error(result.error.message);
  }

  revalidatePath('/admin/pessoas/negocios');
  revalidatePath('/irmaos/negocios');
  revalidatePath('/irmaos', 'layout');
  revalidatePath('/admin/novo/teste-irmao', 'layout');
}

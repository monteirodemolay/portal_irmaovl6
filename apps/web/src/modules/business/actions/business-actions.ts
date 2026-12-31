'use server';

import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import {
  ACTIVITY_ROLES,
  BUSINESS_PAGE_KINDS,
  DomainError,
  JOB_MODES,
  JOB_TYPES,
  LOCATION_KINDS,
  type ActivityRole,
  type BusinessActivityLocation,
  type BusinessPage,
  type BusinessPageInput,
  type BusinessPageKind,
  type BusinessResume,
  type BusinessStatKey,
  type JobMode,
  type JobType,
  type LocationKind,
} from '@vl6/domain';
import { createServerContainer } from '@vl6/infra';
import { requireSession } from '@/lib/auth/require-session';
import { resolverActor } from '@/lib/business/actor';
import { curriculoDoIrmao } from '@/lib/membership/curriculo-unico';
import { invalidarBusiness } from '@/lib/business/snapshot';
import {
  arquivoEnviado,
  enviarArquivoPagina,
  enviarCurriculo,
  validarCurriculo,
  validarImagem,
  validarPdf,
} from '@/lib/business/uploads';
import {
  idDe,
  lista,
  link,
  marcado,
  numero,
  obrigatorio,
  paginaVazia,
  str,
  texto,
  ufDe,
  youtube,
} from './form';

export interface BusinessActionState {
  error: string | null;
  success?: string | null;
}

const OK = (success: string): BusinessActionState => ({ error: null, success });

function falha(error: unknown): BusinessActionState {
  if (error instanceof DomainError) {
    if (error.code === 'forbidden') return { error: 'Você não pode alterar este cadastro.' };
    return { error: error.message };
  }
  console.error('[VL6 Business]', error);
  return { error: 'Não foi possível salvar agora. Tente de novo em instantes.' };
}

async function contexto() {
  const session = await requireSession();
  const actor = await resolverActor(session);
  if (!actor) throw new DomainError('validation', 'Cadastro de Irmão não encontrado.');
  const container = createServerContainer();
  return {
    session,
    ctx: session.authContext,
    actor,
    container,
    business: container.useCases.business,
  };
}

/** Aviso no Portal (primeira versão: só aviso interno, sem WhatsApp nem e-mail). */
async function avisar(
  container: ReturnType<typeof createServerContainer>,
  tenantId: string,
  memberId: string,
  titulo: string,
  mensagem: string,
  link: string,
): Promise<void> {
  try {
    const membro = await container.repositories.member.findById(memberId);
    if (!membro?.userId) return;
    await container.useCases.notifyRecipient.execute({
      tenantId,
      destinatarioId: membro.userId,
      tipo: 'system',
      titulo,
      mensagem,
      link,
      priority: 'normal',
    });
  } catch (error) {
    console.error('[VL6 Business] aviso', error);
  }
}

/** Conta ao Irmão que a Administração mexeu em algo dele. */
async function avisarCorrecao(
  container: ReturnType<typeof createServerContainer>,
  tenantId: string,
  donoId: string,
  autorId: string,
  mensagem: string,
): Promise<void> {
  if (donoId === autorId) return;
  await avisar(
    container,
    tenantId,
    donoId,
    'A Administração alterou um cadastro seu',
    `${mensagem} Confira em Meu espaço, no VL6 Business.`,
    '/business/meu-espaco',
  );
}

/** Telas que mostram o Business de um Irmão. */
function telasDoIrmao(memberId: string): string[] {
  return [
    '/business/meu-espaco',
    `/irmaos/${memberId}`,
    `/comunidade/${memberId}`,
    '/meu-perfil',
    `/admin/pessoas/business/${memberId}`,
  ];
}

function concluir(tenantId: string, ...paths: string[]) {
  invalidarBusiness(tenantId);
  for (const p of ['/business', ...paths]) revalidatePath(p);
}

function umDe<T extends string>(valor: string | null, opcoes: readonly T[], padrao: T): T {
  return valor && (opcoes as readonly string[]).includes(valor) ? (valor as T) : padrao;
}

// ---------------------------------------------------------------- Profissão

export async function salvarProfissaoAction(
  _prev: BusinessActionState,
  form: FormData,
): Promise<BusinessActionState> {
  try {
    const { ctx, actor, container } = await contexto();
    const member = await container.repositories.member.findById(actor.memberId);
    if (!member || member.tenantId !== ctx.tenantId) return { error: 'Cadastro não encontrado.' };
    const profissao = texto(form, 'profissao', 120);
    if (!profissao) return { error: 'Informe sua profissão.' };
    const situacao = umDe(
      texto(form, 'situacaoProfissional'),
      ['ativo', 'aposentado', 'estudante'] as const,
      'ativo',
    );
    await container.repositories.member.update({
      ...member,
      profissao,
      profissaoCbo: texto(form, 'profissaoCbo', 10),
      situacaoProfissional: situacao,
      updatedAt: new Date(),
      updatedBy: ctx.uid,
    });
    concluir(ctx.tenantId, '/business/meu-espaco', `/irmaos/${member.id}`);
    return OK('Profissão salva.');
  } catch (error) {
    return falha(error);
  }
}

// ---------------------------------------------------------------- Páginas

function lerPagina(form: FormData, atual: BusinessPage | null): BusinessPageInput {
  const tipo = umDe<BusinessPageKind>(
    texto(form, 'tipo'),
    BUSINESS_PAGE_KINDS,
    atual?.tipo ?? 'empresa',
  );
  const percentual = numero(form, 'beneficioPercentual');
  return {
    tipo,
    nome: obrigatorio(form, 'nome', 140),
    categoria: texto(form, 'categoria', 80),
    uf: ufDe(form),
    cidade: texto(form, 'cidade', 80),
    endereco: texto(form, 'endereco', 200),
    telefone: texto(form, 'telefone', 30),
    whatsapp: texto(form, 'whatsapp', 30),
    email: texto(form, 'email', 120),
    site: link(texto(form, 'site', 200)),
    instagram: texto(form, 'instagram', 100),
    facebook: link(texto(form, 'facebook', 200)),
    linkedin: link(texto(form, 'linkedin', 200)),
    horario: texto(form, 'horario', 200),
    sobre: texto(form, 'sobre', 3000),
    fundacao: numero(form, 'fundacao'),
    missao: texto(form, 'missao', 600),
    diferenciais: texto(form, 'diferenciais', 600),
    regioesAtendidas: texto(form, 'regioesAtendidas', 300),
    linhaFornecimento: texto(form, 'linhaFornecimento', 600),
    cnpj: texto(form, 'cnpj', 20),
    razaoSocial: texto(form, 'razaoSocial', 200),
    logoUrl: atual?.logoUrl ?? null,
    catalogoUrl: atual?.catalogoUrl ?? null,
    catalogoNome: atual?.catalogoNome ?? null,
    portfolio: atual?.portfolio ?? [],
    registros: lista(form, 'registros', (i) => {
      const tipoReg = str(i, 'tipo', 60);
      const descricao = str(i, 'descricao', 200);
      return tipoReg && descricao ? { id: idDe(i), tipo: tipoReg, descricao } : null;
    }),
    equipe: lista(form, 'equipe', (i) => {
      const nome = str(i, 'nome', 100);
      const funcao = str(i, 'funcao', 100);
      return nome ? { id: idDe(i), nome, funcao: funcao ?? '' } : null;
    }),
    produtos: lista(
      form,
      'produtos',
      (i) => {
        const nome = str(i, 'nome', 120);
        if (!nome) return null;
        const precoTexto = str(i, 'preco', 20);
        const preco = precoTexto ? Number(precoTexto.replace(/\./g, '').replace(',', '.')) : NaN;
        return {
          id: idDe(i),
          nome,
          descricao: str(i, 'descricao', 300),
          preco: Number.isFinite(preco) ? preco : null,
          publicado: i.publicado !== false,
        };
      },
      200,
    ),
    unidades: lista(form, 'unidades', (i) => {
      const nome = str(i, 'nome', 120);
      return nome ? { id: idDe(i), nome, endereco: str(i, 'endereco', 200) } : null;
    }),
    beneficio:
      percentual || texto(form, 'beneficioCondicao') || texto(form, 'beneficioTexto')
        ? {
            percentual: percentual ? Math.max(1, Math.min(100, Math.round(percentual))) : null,
            condicao: texto(form, 'beneficioCondicao', 200),
            texto: texto(form, 'beneficioTexto', 400),
          }
        : null,
  };
}

export async function salvarPaginaAction(
  _prev: BusinessActionState,
  form: FormData,
): Promise<BusinessActionState> {
  let destino: string | null = null;
  try {
    const { ctx, actor, business, container } = await contexto();
    const pageId = texto(form, 'pageId', 60) ?? undefined;
    const atual = pageId ? await container.businessRepositories.pages.findById(pageId) : null;
    const page = await business.savePage(ctx, actor, lerPagina(form, atual), pageId);
    concluir(ctx.tenantId, `/business/${page.id}`, '/business/meu-espaco');
    if (!pageId) destino = `/business/${page.id}/editar?nova=1`;
    else return OK('Página salva.');
  } catch (error) {
    return falha(error);
  }
  redirect(destino!);
}

async function alterarPagina(
  form: FormData,
  alterar: (page: BusinessPage, ctxTenant: string) => Promise<Partial<BusinessPage> | string>,
  mensagem: string,
): Promise<BusinessActionState> {
  try {
    const { ctx, actor, business, container } = await contexto();
    const pageId = obrigatorio(form, 'pageId', 60);
    const page = await container.businessRepositories.pages.findById(pageId);
    if (!page || page.tenantId !== ctx.tenantId) return { error: 'Página não encontrada.' };
    if (!(await business.canEditPage(ctx, actor, page)))
      return { error: 'Você não pode alterar esta página.' };
    const mudanca = await alterar(page, ctx.tenantId);
    if (typeof mudanca === 'string') return { error: mudanca };
    const {
      id: _i,
      tenantId: _t,
      createdAt: _c,
      updatedAt: _u,
      createdBy: _cb,
      updatedBy: _ub,
      deletedAt: _d,
      status: _s,
      ativo: _a,
      atualizadaPorNome: _n,
      criadaPorMemberId: _m,
      ...resto
    } = {
      ...page,
      ...mudanca,
    };
    await business.savePage(ctx, actor, resto, page.id);
    concluir(ctx.tenantId, `/business/${page.id}`, `/business/${page.id}/editar`);
    return OK(mensagem);
  } catch (error) {
    return falha(error);
  }
}

export async function enviarLogoAction(
  _prev: BusinessActionState,
  form: FormData,
): Promise<BusinessActionState> {
  return alterarPagina(
    form,
    async (page, tenantId) => {
      const file = arquivoEnviado(form.get('logo'));
      if (!file) return 'Escolha a imagem da logo.';
      const erro = validarImagem(file);
      if (erro) return erro;
      return { logoUrl: await enviarArquivoPagina(tenantId, page.id, 'logo', file) };
    },
    'Logo atualizada.',
  );
}

export async function enviarCatalogoAction(
  _prev: BusinessActionState,
  form: FormData,
): Promise<BusinessActionState> {
  return alterarPagina(
    form,
    async (page, tenantId) => {
      if (form.get('remover') === '1') return { catalogoUrl: null, catalogoNome: null };
      const file = arquivoEnviado(form.get('catalogo'));
      if (!file) return 'Escolha o arquivo PDF.';
      const erro = validarPdf(file);
      if (erro) return erro;
      return {
        catalogoUrl: await enviarArquivoPagina(tenantId, page.id, 'catalogo', file),
        catalogoNome: texto(form, 'catalogoNome', 100) ?? file.name.replace(/\.pdf$/i, ''),
      };
    },
    'Catálogo atualizado.',
  );
}

export async function adicionarPortfolioAction(
  _prev: BusinessActionState,
  form: FormData,
): Promise<BusinessActionState> {
  return alterarPagina(
    form,
    async (page, tenantId) => {
      if (page.portfolio.length >= 12)
        return 'O portfólio já tem 12 itens. Remova um para incluir outro.';
      const titulo = texto(form, 'titulo', 120);
      if (!titulo) return 'Dê um título ao trabalho.';
      const file = arquivoEnviado(form.get('foto'));
      const video = youtube(texto(form, 'video', 300));
      if (!file && !video) return 'Envie uma foto ou cole um link do YouTube.';
      let url: string;
      if (file) {
        const erro = validarImagem(file);
        if (erro) return erro;
        url = await enviarArquivoPagina(tenantId, page.id, 'portfolio', file);
      } else {
        url = video!;
      }
      return {
        portfolio: [
          ...page.portfolio,
          {
            id: randomUUID(),
            tipo: file ? 'foto' : 'video',
            url,
            titulo,
            descricao: texto(form, 'descricao', 200),
            ano: texto(form, 'ano', 4),
          },
        ],
      };
    },
    'Trabalho incluído no portfólio.',
  );
}

export async function removerPortfolioAction(
  _prev: BusinessActionState,
  form: FormData,
): Promise<BusinessActionState> {
  const itemId = obrigatorio(form, 'itemId', 60);
  return alterarPagina(
    form,
    async (page) => ({ portfolio: page.portfolio.filter((i) => i.id !== itemId) }),
    'Item removido do portfólio.',
  );
}

// ---------------------------------------------------------------- Atividades

function lerLocais(form: FormData): BusinessActivityLocation[] {
  return lista(
    form,
    'locais',
    (i) => {
      const nome = str(i, 'nome', 140);
      if (!nome) return null;
      const tipo = umDe<LocationKind>(str(i, 'tipo', 20), LOCATION_KINDS, 'empresa');
      return {
        id: idDe(i),
        nome,
        pageId: str(i, 'pageId', 60),
        tipo,
        regime: str(i, 'regime', 20) === 'publico' ? 'publico' : 'particular',
        dias: str(i, 'dias', 120),
        horario: str(i, 'horario', 120),
        telefoneAgendamento: str(i, 'telefoneAgendamento', 30),
        convenios: str(i, 'convenios', 300),
      };
    },
    20,
  );
}

export async function salvarAtividadeAction(
  _prev: BusinessActionState,
  form: FormData,
): Promise<BusinessActionState> {
  try {
    const { ctx, actor, business, container } = await contexto();
    const como = umDe<ActivityRole>(texto(form, 'como'), ACTIVITY_ROLES, 'empregado');
    const memberId = texto(form, 'memberId', 60) ?? actor.memberId;
    let pageId = texto(form, 'pageId', 60);
    const novoLocal = texto(form, 'novoLocalNome', 140);
    const ocupacao = obrigatorio(form, 'ocupacao', 120);

    // "Cadastrar este local": cria a página na hora, sem fila.
    if (!pageId && novoLocal) {
      const tipoPagina: BusinessPageKind =
        como === 'servidor'
          ? 'orgao'
          : como === 'professor' || como === 'estudante'
            ? 'instituicao'
            : como === 'produtor'
              ? 'produtor'
              : 'empresa';
      const nova = await business.savePage(ctx, actor, {
        ...paginaVazia(tipoPagina, novoLocal),
        uf: ufDe(form),
        cidade: texto(form, 'cidade', 80),
      });
      pageId = nova.id;
    }
    // Profissional liberal sem local da lista: página do próprio Irmão.
    if (!pageId && como === 'liberal') {
      const membro = await container.repositories.member.findById(memberId);
      const nova = await business.savePage(ctx, actor, {
        ...paginaVazia('profissional', `${membro?.nomeCompleto ?? actor.nome} · ${ocupacao}`),
        uf: ufDe(form),
        cidade: texto(form, 'cidade', 80),
      });
      pageId = nova.id;
    }

    // Locais escritos à mão: liga à página que já existe com o mesmo nome.
    const snapPages = await container.businessRepositories.pages.listByTenant(ctx.tenantId);
    const chave = (v: string) =>
      v
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
    const locais = lerLocais(form).map((l) => {
      if (l.pageId) return l;
      const achada = snapPages.find((p) => p.deletedAt === null && chave(p.nome) === chave(l.nome));
      return achada ? { ...l, pageId: achada.id } : l;
    });
    if (marcado(form, 'atendeSus') && !locais.some((l) => l.regime === 'publico')) {
      const pagina = pageId ? snapPages.find((p) => p.id === pageId) : null;
      const unidade = pagina?.unidades.find((u) => u.id === texto(form, 'unidadeId', 60));
      locais.push({
        id: randomUUID(),
        nome: unidade?.nome ?? pagina?.nome ?? 'Unidade pública',
        pageId: pageId ?? null,
        tipo: 'publico',
        regime: 'publico',
        dias: null,
        horario: null,
        telefoneAgendamento: null,
        convenios: null,
      });
    }

    const activityId = texto(form, 'activityId', 60) ?? undefined;
    await business.saveActivity(
      ctx,
      actor,
      {
        memberId,
        pageId,
        como,
        ocupacao,
        ocupacaoCbo: texto(form, 'ocupacaoCbo', 10),
        funcao: texto(form, 'funcao', 120),
        setor: texto(form, 'setor', 120),
        unidadeId: texto(form, 'unidadeId', 60),
        locais,
        registroProfissional: texto(form, 'registroProfissional', 80),
        especialidades: texto(form, 'especialidades', 300),
        convenios: texto(form, 'convenios', 300),
        familiarNome: texto(form, 'familiarNome', 120),
        telefonePessoalVisivel: texto(form, 'telefonePessoal') === 'mostrar',
        inicio: texto(form, 'inicio', 7),
        fim: null,
        aceitouRegras: marcado(form, 'aceite'),
      },
      activityId,
    );
    if (memberId !== actor.memberId && !activityId) {
      await avisar(
        container,
        ctx.tenantId,
        memberId,
        'A Administração cadastrou uma atividade sua',
        `"${ocupacao}" foi incluída no VL6 Business. Confira, edite ou remova em Meu espaço.`,
        '/business/meu-espaco',
      );
    }
    concluir(ctx.tenantId, ...telasDoIrmao(memberId), pageId ? `/business/${pageId}` : '/business');
    return OK(activityId ? 'Atividade atualizada.' : 'Atividade publicada. Quer adicionar outra?');
  } catch (error) {
    return falha(error);
  }
}

export async function encerrarAtividadeAction(
  _prev: BusinessActionState,
  form: FormData,
): Promise<BusinessActionState> {
  try {
    const { ctx, actor, business, container } = await contexto();
    const atividade = await business.endActivity(
      ctx,
      actor,
      obrigatorio(form, 'activityId', 60),
      texto(form, 'fim', 7),
    );
    await avisarCorrecao(
      container,
      ctx.tenantId,
      atividade.memberId,
      actor.memberId,
      `O vínculo "${atividade.ocupacao}" foi encerrado.`,
    );
    concluir(ctx.tenantId, ...telasDoIrmao(atividade.memberId));
    return OK('Vínculo encerrado. Ele continua no seu histórico profissional.');
  } catch (error) {
    return falha(error);
  }
}

export async function removerAtividadeAction(
  _prev: BusinessActionState,
  form: FormData,
): Promise<BusinessActionState> {
  try {
    const { ctx, actor, business, container } = await contexto();
    const atividade = await business.removeActivity(
      ctx,
      actor,
      obrigatorio(form, 'activityId', 60),
    );
    await avisarCorrecao(
      container,
      ctx.tenantId,
      atividade.memberId,
      actor.memberId,
      `A atividade "${atividade.ocupacao}" foi removida.`,
    );
    concluir(ctx.tenantId, ...telasDoIrmao(atividade.memberId));
    return OK('Atividade removida.');
  } catch (error) {
    return falha(error);
  }
}

// ---------------------------------------------------------------- Vagas

export async function salvarVagaAction(
  _prev: BusinessActionState,
  form: FormData,
): Promise<BusinessActionState> {
  try {
    const { ctx, actor, business, container } = await contexto();
    const pageId = texto(form, 'pageId', 60);
    const page = pageId ? await container.businessRepositories.pages.findById(pageId) : null;
    const prazoTexto = texto(form, 'prazo', 10);
    const prazo = prazoTexto ? new Date(`${prazoTexto}T23:59:00-03:00`) : null;
    if (!prazo || Number.isNaN(prazo.getTime())) return { error: 'Informe o prazo de inscrição.' };
    const jobId = texto(form, 'jobId', 60) ?? undefined;
    await business.saveJob(
      ctx,
      actor,
      {
        pageId: page?.id ?? null,
        empresaNome: page?.nome ?? obrigatorio(form, 'empresaNome', 140),
        titulo: obrigatorio(form, 'titulo', 140),
        uf: ufDe(form) ?? page?.uf ?? null,
        cidade: texto(form, 'cidade', 80) ?? page?.cidade ?? null,
        modalidade: umDe<JobMode>(texto(form, 'modalidade'), JOB_MODES, 'presencial'),
        tipoVaga: umDe<JobType>(texto(form, 'tipoVaga'), JOB_TYPES, 'efetivo'),
        area: texto(form, 'area', 80),
        descricao: obrigatorio(form, 'descricao', 3000),
        requisitos: texto(form, 'requisitos', 2000),
        faixaSalarial: texto(form, 'faixaSalarial', 80),
        prazo,
        candidaturaPortal: marcado(form, 'candidaturaPortal'),
        candidaturaLink: link(texto(form, 'candidaturaLink', 300)),
        candidaturaEmail: texto(form, 'candidaturaEmail', 120),
        candidaturaWhatsapp: texto(form, 'candidaturaWhatsapp', 30),
        candidaturaOutro: texto(form, 'candidaturaOutro', 200),
        aceitaIndicados: marcado(form, 'aceitaIndicados'),
      },
      jobId,
    );
    if (!jobId) {
      // Aviso aos Irmãos disponíveis (e aos que têm indicados, se a vaga aceita).
      const resumes = await container.businessRepositories.resumes.listByTenant(ctx.tenantId);
      const agora = new Date();
      const alvos = new Set(
        resumes
          .filter((r) => r.deletedAt === null && r.disponibilidade !== 'nao')
          .filter(
            (r) =>
              r.tipo === 'irmao' ||
              (marcado(form, 'aceitaIndicados') && (!r.venceEm || r.venceEm > agora)),
          )
          .map((r) => r.ownerMemberId)
          .filter((id) => id !== actor.memberId),
      );
      const titulo = obrigatorio(form, 'titulo', 140);
      for (const id of [...alvos].slice(0, 60)) {
        await avisar(
          container,
          ctx.tenantId,
          id,
          'Nova vaga no VL6 Business',
          `"${titulo}". Veja se interessa a você ou a um indicado seu.`,
          '/business?aba=vagas',
        );
      }
    }
    concluir(ctx.tenantId, '/business/meu-espaco');
    return OK(jobId ? 'Vaga atualizada.' : 'Vaga publicada.');
  } catch (error) {
    return falha(error);
  }
}

export async function encerrarVagaAction(
  _prev: BusinessActionState,
  form: FormData,
): Promise<BusinessActionState> {
  try {
    const { ctx, actor, business, container } = await contexto();
    const vaga = await business.closeJob(ctx, actor, obrigatorio(form, 'jobId', 60));
    await avisarCorrecao(
      container,
      ctx.tenantId,
      vaga.publicadaPorMemberId,
      actor.memberId,
      `A vaga "${vaga.titulo}" foi encerrada.`,
    );
    concluir(ctx.tenantId, ...telasDoIrmao(vaga.publicadaPorMemberId));
    return OK('Vaga encerrada.');
  } catch (error) {
    return falha(error);
  }
}

export async function candidatarAction(
  _prev: BusinessActionState,
  form: FormData,
): Promise<BusinessActionState> {
  try {
    const { ctx, actor, business, container } = await contexto();
    const jobId = obrigatorio(form, 'jobId', 60);
    await business.apply(
      ctx,
      actor,
      jobId,
      obrigatorio(form, 'resumeId', 60),
      texto(form, 'mensagem', 1000),
    );
    const vaga = await container.businessRepositories.jobs.findById(jobId);
    if (vaga) {
      await avisar(
        container,
        ctx.tenantId,
        vaga.publicadaPorMemberId,
        'Nova candidatura no VL6 Business',
        `Chegou uma candidatura para "${vaga.titulo}".`,
        `/business/vagas/${jobId}`,
      );
    }
    concluir(ctx.tenantId, `/business/vagas/${jobId}`);
    return OK('Candidatura enviada. Quem publicou a vaga vê seu currículo no Portal.');
  } catch (error) {
    return falha(error);
  }
}

// ---------------------------------------------------------------- Currículos

function lerCurriculo(form: FormData) {
  return {
    titulo: texto(form, 'titulo', 140),
    resumo: texto(form, 'resumo', 2000),
    disponibilidade: umDe(
      texto(form, 'disponibilidade'),
      ['nao', 'aberto', 'disponivel'] as const,
      'nao',
    ),
    visibilidadeDisponibilidade: umDe(
      texto(form, 'visibilidade'),
      ['irmaos', 'recrutadores'] as const,
      'irmaos',
    ),
    areasInteresse: texto(form, 'areasInteresse', 300),
    cidadesInteresse: texto(form, 'cidadesInteresse', 300),
    modalidadeInteresse: texto(form, 'modalidadeInteresse', 100),
    formacao: lista(form, 'formacao', (i) => {
      const curso = str(i, 'curso', 160);
      return curso
        ? {
            id: idDe(i),
            nivel: str(i, 'nivel', 60) ?? '',
            curso,
            instituicao: str(i, 'instituicao', 160) ?? '',
            ano: str(i, 'ano', 4),
          }
        : null;
    }),
    complementar: lista(form, 'complementar', (i) => {
      const curso = str(i, 'curso', 160);
      return curso
        ? {
            id: idDe(i),
            curso,
            instituicao: str(i, 'instituicao', 160),
            cargaHoraria: str(i, 'cargaHoraria', 20),
            ano: str(i, 'ano', 4),
          }
        : null;
    }),
    atuacao: lista(form, 'atuacao', (i) => {
      const organizacao = str(i, 'organizacao', 160);
      return organizacao
        ? {
            id: idDe(i),
            organizacao,
            cargo: str(i, 'cargo', 120) ?? '',
            inicio: str(i, 'inicio', 7),
            fim: str(i, 'fim', 7),
            descricao: str(i, 'descricao', 600),
            pageId: str(i, 'pageId', 60),
          }
        : null;
    }),
    idiomas: lista(form, 'idiomas', (i) => {
      const idioma = str(i, 'idioma', 60);
      return idioma ? { id: idDe(i), idioma, nivel: str(i, 'nivel', 120) ?? '' } : null;
    }),
    areas: (texto(form, 'areas', 600) ?? '')
      .split(/[,;\n]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 20),
    aptidoes: (texto(form, 'aptidoes', 600) ?? '')
      .split(/[,;\n]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 20),
    producoes: lista(form, 'producoes', (i) => {
      const descricao = str(i, 'descricao', 300);
      return descricao ? { id: idDe(i), descricao, ano: str(i, 'ano', 4) } : null;
    }),
    infoAdicionais: texto(form, 'infoAdicionais', 1000),
    lattesUrl: link(texto(form, 'lattesUrl', 200)),
  };
}

export async function salvarCurriculoAction(
  _prev: BusinessActionState,
  form: FormData,
): Promise<BusinessActionState> {
  let destino: string | null = null;
  try {
    const { ctx, actor, business, container } = await contexto();
    const resumeId = texto(form, 'resumeId', 60) ?? undefined;
    const tipo = texto(form, 'tipo') === 'indicado' ? 'indicado' : 'irmao';
    const atual: BusinessResume | null = resumeId
      ? await container.businessRepositories.resumes.findById(resumeId)
      : tipo === 'irmao'
        ? curriculoDoIrmao(
            await container.businessRepositories.resumes.listByTenant(ctx.tenantId),
            actor.memberId,
          )
        : null;
    const doIrmao = tipo === 'irmao' && atual?.tipo !== 'indicado';
    // Currículo do Irmão: formações, certificados, empregos, aptidões, resumo e
    // Lattes vêm do perfil e não estão neste formulário. O que ainda não foi
    // passado para lá fica como estava.
    const doPerfil = doIrmao
      ? {
          resumo: atual?.resumo ?? null,
          formacao: atual?.formacao ?? [],
          complementar: atual?.complementar ?? [],
          atuacao: atual?.atuacao ?? [],
          aptidoes: atual?.aptidoes ?? [],
          lattesUrl: atual?.lattesUrl ?? null,
          // Mostrar ou não os dados do perfil é escolha só do dono.
          ...(atual && atual.ownerMemberId !== actor.memberId
            ? {}
            : { usaDadosDoPerfil: marcado(form, 'usaDadosDoPerfil') }),
        }
      : {};
    const arquivo = arquivoEnviado(form.get('arquivo'));
    if (arquivo) {
      const erro = validarCurriculo(arquivo);
      if (erro) return { error: erro };
    }
    const salvo = await business.saveResume(
      ctx,
      actor,
      {
        ...lerCurriculo(form),
        ...doPerfil,
        tipo,
        indicadoNome: tipo === 'indicado' ? texto(form, 'indicadoNome', 120) : null,
        indicadoParentesco: tipo === 'indicado' ? texto(form, 'indicadoParentesco', 60) : null,
        arquivoUrl: form.get('removerArquivo') === '1' ? null : (atual?.arquivoUrl ?? null),
        arquivoNome: form.get('removerArquivo') === '1' ? null : (atual?.arquivoNome ?? null),
        autorizacaoConfirmada: marcado(form, 'autorizacao'),
      },
      resumeId,
    );
    if (arquivo) {
      const url = await enviarCurriculo(ctx.tenantId, salvo.id, arquivo);
      const {
        id: _i,
        tenantId: _t,
        createdAt: _c,
        updatedAt: _u,
        createdBy: _cb,
        updatedBy: _ub,
        deletedAt: _d,
        status: _s,
        ativo: _a,
        ownerMemberId: _o,
        autorizacaoConfirmadaEm: _ac,
        venceEm: _v,
        ...resto
      } = salvo;
      await business.saveResume(
        ctx,
        actor,
        { ...resto, arquivoUrl: url, arquivoNome: arquivo.name, autorizacaoConfirmada: true },
        salvo.id,
      );
    }
    await avisarCorrecao(
      container,
      ctx.tenantId,
      salvo.ownerMemberId,
      actor.memberId,
      salvo.tipo === 'indicado'
        ? `O cadastro de ${salvo.indicadoNome}, que você indicou, foi corrigido.`
        : 'Seu currículo foi corrigido.',
    );
    concluir(
      ctx.tenantId,
      `/business/curriculos/${salvo.id}`,
      ...telasDoIrmao(salvo.ownerMemberId),
    );
    if (!resumeId) destino = `/business/curriculos/${salvo.id}`;
    else
      return OK(
        salvo.ownerMemberId !== actor.memberId
          ? 'Correção salva. O Irmão recebe um aviso.'
          : tipo === 'indicado'
            ? 'Indicado salvo. Vale por mais 90 dias.'
            : 'Currículo salvo.',
      );
  } catch (error) {
    return falha(error);
  }
  redirect(destino!);
}

export async function removerCurriculoAction(
  _prev: BusinessActionState,
  form: FormData,
): Promise<BusinessActionState> {
  try {
    const { ctx, actor, business, container } = await contexto();
    const curriculo = await business.removeResume(ctx, actor, obrigatorio(form, 'resumeId', 60));
    await avisarCorrecao(
      container,
      ctx.tenantId,
      curriculo.ownerMemberId,
      actor.memberId,
      curriculo.tipo === 'indicado'
        ? `O cadastro de ${curriculo.indicadoNome}, que você indicou, foi removido.`
        : 'Seu currículo do VL6 Business foi removido.',
    );
    concluir(ctx.tenantId, ...telasDoIrmao(curriculo.ownerMemberId));
    return OK('Currículo removido.');
  } catch (error) {
    return falha(error);
  }
}

// ---------------------------------------------------------------- Denúncia, totais e Administração

export async function denunciarAction(
  _prev: BusinessActionState,
  form: FormData,
): Promise<BusinessActionState> {
  try {
    const { ctx, actor, business } = await contexto();
    const alvoTipo = umDe(
      texto(form, 'alvoTipo'),
      ['pagina', 'vaga', 'curriculo'] as const,
      'pagina',
    );
    await business.report(
      ctx,
      actor,
      alvoTipo,
      obrigatorio(form, 'alvoId', 60),
      obrigatorio(form, 'motivo', 1000),
    );
    return OK('Obrigado. A Administração vai analisar.');
  } catch (error) {
    return falha(error);
  }
}

/** Contagem de totais (visita, WhatsApp, benefício). Nunca guarda quem. */
export async function contarAction(pageId: string, chave: BusinessStatKey): Promise<void> {
  try {
    const { ctx, business } = await contexto();
    if (!['visitas', 'mensagens', 'whatsapp', 'beneficios', 'usos'].includes(chave)) return;
    await business.countStat(ctx, pageId, chave);
  } catch {
    // Total é informativo: falha aqui nunca atrapalha o Irmão.
  }
}

export async function adminPaginaAction(
  _prev: BusinessActionState,
  form: FormData,
): Promise<BusinessActionState> {
  try {
    const { ctx, business } = await contexto();
    const remover = texto(form, 'acao') === 'remover';
    await business.setPageRemoved(ctx, obrigatorio(form, 'pageId', 60), remover);
    concluir(ctx.tenantId, '/admin/pessoas/business');
    return OK(remover ? 'Página retirada do ar.' : 'Página devolvida ao ar.');
  } catch (error) {
    return falha(error);
  }
}

export async function resolverDenunciaAction(
  _prev: BusinessActionState,
  form: FormData,
): Promise<BusinessActionState> {
  try {
    const { ctx, business } = await contexto();
    await business.resolveReport(ctx, obrigatorio(form, 'reportId', 60));
    revalidatePath('/admin/pessoas/business');
    return OK('Denúncia marcada como resolvida.');
  } catch (error) {
    return falha(error);
  }
}

export async function unirCategoriaAction(
  _prev: BusinessActionState,
  form: FormData,
): Promise<BusinessActionState> {
  try {
    const { ctx, business } = await contexto();
    const de = obrigatorio(form, 'de', 80);
    const para = obrigatorio(form, 'para', 80);
    if (!de || !para) return { error: 'Escolha as duas categorias.' };
    const total = await business.mergeCategory(ctx, de, para);
    concluir(ctx.tenantId, '/admin/pessoas/business');
    return OK(`Categoria unida. ${total} página(s) atualizada(s).`);
  } catch (error) {
    return falha(error);
  }
}

/** Liga uma profissão escrita em "Outra" a um código da CBO (Administração). */
export async function ligarProfissaoCboAction(
  _prev: BusinessActionState,
  form: FormData,
): Promise<BusinessActionState> {
  try {
    const { ctx, container, business } = await contexto();
    if (!business.isAdmin(ctx)) return { error: 'Somente a Administração.' };
    const member = await container.repositories.member.findById(obrigatorio(form, 'memberId', 60));
    if (!member || member.tenantId !== ctx.tenantId) return { error: 'Irmão não encontrado.' };
    const codigo = texto(form, 'profissaoCbo', 10);
    if (!codigo) return { error: 'Escolha a ocupação da lista.' };
    await container.repositories.member.update({
      ...member,
      profissaoCbo: codigo,
      updatedAt: new Date(),
      updatedBy: ctx.uid,
    });
    concluir(ctx.tenantId, '/admin/pessoas/business');
    return OK('Profissão ligada à CBO.');
  } catch (error) {
    return falha(error);
  }
}

/** Preenchimento pelo CNPJ: busca na base pública; o Irmão confere antes de salvar. */
export async function consultarCnpjAction(
  cnpj: string,
): Promise<
  { ok: true; nome: string; cidade: string | null; uf: string | null } | { ok: false; erro: string }
> {
  await requireSession();
  const { lookupCnpj } = await import('@/lib/central/cnpj-lookup');
  const r = await lookupCnpj(cnpj);
  if ('reason' in r) {
    return {
      ok: false,
      erro:
        r.reason === 'invalid'
          ? 'CNPJ inválido.'
          : r.reason === 'not_found'
            ? 'CNPJ não encontrado na base pública.'
            : 'Consulta indisponível agora. Preencha à mão.',
    };
  }
  return { ok: true, nome: r.nomeEmpresa, cidade: r.cidade, uf: r.uf ?? null };
}

import type { AuthContext } from '../../shared/auth-context';
import { hasPermission, requirePermission } from '../../shared/auth-context';
import type { IClock, IIdGenerator } from '../../shared/ports';
import { ForbiddenError, NotFoundError, ValidationError } from '../../shared/result';
import type {
  BusinessActivity,
  BusinessApplication,
  BusinessCategory,
  BusinessJob,
  BusinessPage,
  BusinessReport,
  BusinessResume,
  BusinessStatKey,
} from './entities';
import { isPublicKind } from './entities';
import {
  DEFAULT_BUSINESS_CATEGORIES,
  INDICADO_VALIDADE_DIAS,
  isActiveActivity,
  monthKey,
  normalizeText,
} from './lib';
import type {
  IBusinessActivityRepository,
  IBusinessApplicationRepository,
  IBusinessCategoryRepository,
  IBusinessJobRepository,
  IBusinessPageRepository,
  IBusinessReportRepository,
  IBusinessResumeRepository,
  IBusinessStatsRepository,
} from './repositories';

export interface BusinessServiceDeps {
  pages: IBusinessPageRepository;
  activities: IBusinessActivityRepository;
  jobs: IBusinessJobRepository;
  applications: IBusinessApplicationRepository;
  resumes: IBusinessResumeRepository;
  reports: IBusinessReportRepository;
  categories: IBusinessCategoryRepository;
  stats: IBusinessStatsRepository;
  clock: IClock;
  ids: IIdGenerator;
}

/** Quem está agindo: o Irmão logado, resolvido no servidor pelo `uid`. */
export interface BusinessActor {
  memberId: string;
  nome: string;
}

type Editable<T> = Omit<
  T,
  | 'id'
  | 'tenantId'
  | 'createdAt'
  | 'updatedAt'
  | 'createdBy'
  | 'updatedBy'
  | 'deletedAt'
  | 'status'
  | 'ativo'
>;

export type BusinessPageInput = Omit<
  Editable<BusinessPage>,
  'atualizadaPorNome' | 'criadaPorMemberId'
>;
export type BusinessActivityInput = Omit<
  Editable<BusinessActivity>,
  'cadastradaPelaAdministracao' | 'aceiteRegrasEm' | 'encerrada'
> & { aceitouRegras: boolean };
export type BusinessJobInput = Omit<Editable<BusinessJob>, 'publicadaPorMemberId' | 'encerradaEm'>;
export type BusinessResumeInput = Omit<
  Editable<BusinessResume>,
  'ownerMemberId' | 'autorizacaoConfirmadaEm' | 'venceEm'
> & { autorizacaoConfirmada?: boolean };

const READ = 'memberDirectory:read' as const;
const ADMIN = 'member:manage' as const;

/**
 * Regras do VL6 Business. Sem fila de aprovação: o Irmão cadastra e edita
 * direto e a Administração supervisiona depois (decisão de 18/12). Toda
 * escrita confere posse no servidor: a página é editada por quem a criou,
 * por Irmão com atividade ativa nela ou pela Administração.
 */
export class BusinessService {
  constructor(private readonly deps: BusinessServiceDeps) {}

  isAdmin(ctx: AuthContext): boolean {
    return hasPermission(ctx, ADMIN);
  }

  private base(ctx: AuthContext) {
    const now = this.deps.clock.now();
    return {
      id: this.deps.ids.next(),
      tenantId: ctx.tenantId,
      createdAt: now,
      updatedAt: now,
      createdBy: ctx.uid,
      updatedBy: ctx.uid,
      deletedAt: null,
      status: 'active' as const,
      ativo: true,
    };
  }

  private touch<T extends { updatedAt: Date; updatedBy: string }>(ctx: AuthContext, entity: T): T {
    return { ...entity, updatedAt: this.deps.clock.now(), updatedBy: ctx.uid };
  }

  private async load<T extends { tenantId: string; deletedAt: Date | null }>(
    ctx: AuthContext,
    repo: { findById(id: string): Promise<T | null> },
    nome: string,
    id: string,
  ): Promise<T> {
    const entity = await repo.findById(id);
    if (!entity || entity.tenantId !== ctx.tenantId) throw new NotFoundError(nome, id);
    return entity;
  }

  async canEditPage(ctx: AuthContext, actor: BusinessActor, page: BusinessPage): Promise<boolean> {
    if (this.isAdmin(ctx)) return true;
    if (page.criadaPorMemberId === actor.memberId) return true;
    const activities = await this.deps.activities.listByTenant(ctx.tenantId);
    return activities.some(
      (a) => a.memberId === actor.memberId && a.pageId === page.id && isActiveActivity(a),
    );
  }

  async savePage(
    ctx: AuthContext,
    actor: BusinessActor,
    input: BusinessPageInput,
    pageId?: string,
  ): Promise<BusinessPage> {
    requirePermission(ctx, READ);
    const nome = input.nome.trim();
    if (nome.length < 2) throw new ValidationError('Informe o nome da página.');
    if (input.portfolio.length > 12) throw new ValidationError('O portfólio aceita até 12 itens.');
    const limpo: BusinessPageInput = {
      ...input,
      nome,
      beneficio: isPublicKind(input.tipo) ? null : input.beneficio,
      produtos: isPublicKind(input.tipo) ? [] : input.produtos,
    };

    if (!pageId) {
      const page: BusinessPage = {
        ...this.base(ctx),
        ...limpo,
        atualizadaPorNome: actor.nome,
        criadaPorMemberId: actor.memberId,
      };
      await this.deps.pages.save(page);
      if (limpo.categoria) await this.ensureCategory(ctx, actor, limpo.categoria);
      return page;
    }

    const atual = await this.load(ctx, this.deps.pages, 'Página', pageId);
    if (!(await this.canEditPage(ctx, actor, atual))) throw new ForbiddenError('business:page');
    const page: BusinessPage = this.touch(ctx, {
      ...atual,
      ...limpo,
      atualizadaPorNome: actor.nome,
    });
    await this.deps.pages.save(page);
    if (limpo.categoria) await this.ensureCategory(ctx, actor, limpo.categoria);
    return page;
  }

  /** Só a Administração tira uma página do ar (e pode devolver). */
  async setPageRemoved(ctx: AuthContext, pageId: string, removida: boolean): Promise<void> {
    requirePermission(ctx, ADMIN);
    const atual = await this.load(ctx, this.deps.pages, 'Página', pageId);
    await this.deps.pages.save(
      this.touch(ctx, {
        ...atual,
        deletedAt: removida ? this.deps.clock.now() : null,
        ativo: !removida,
        status: removida ? 'archived' : 'active',
      }),
    );
  }

  /** Categoria nova entra direto (sem fila); a Administração une parecidas depois. */
  async ensureCategory(ctx: AuthContext, actor: BusinessActor | null, nome: string): Promise<void> {
    const limpo = nome.trim();
    if (!limpo) return;
    const existentes = await this.deps.categories.listByTenant(ctx.tenantId);
    if (existentes.some((c) => normalizeText(c.nome) === normalizeText(limpo))) return;
    if (DEFAULT_BUSINESS_CATEGORIES.some((c) => normalizeText(c) === normalizeText(limpo))) return;
    const categoria: BusinessCategory = {
      ...this.base(ctx),
      nome: limpo,
      criadaPorMemberId: actor?.memberId ?? null,
    };
    await this.deps.categories.save(categoria);
  }

  /** Administração: troca a categoria de todas as páginas e apaga a repetida. */
  async mergeCategory(ctx: AuthContext, de: string, para: string): Promise<number> {
    requirePermission(ctx, ADMIN);
    const pages = await this.deps.pages.listByTenant(ctx.tenantId);
    let total = 0;
    for (const page of pages) {
      if (normalizeText(page.categoria) === normalizeText(de)) {
        await this.deps.pages.save(this.touch(ctx, { ...page, categoria: para }));
        total += 1;
      }
    }
    const categorias = await this.deps.categories.listByTenant(ctx.tenantId);
    for (const c of categorias) {
      if (normalizeText(c.nome) === normalizeText(de) && c.deletedAt === null) {
        await this.deps.categories.save(
          this.touch(ctx, { ...c, deletedAt: this.deps.clock.now(), ativo: false }),
        );
      }
    }
    return total;
  }

  async saveActivity(
    ctx: AuthContext,
    actor: BusinessActor,
    input: BusinessActivityInput,
    activityId?: string,
  ): Promise<BusinessActivity> {
    requirePermission(ctx, READ);
    const admin = this.isAdmin(ctx);
    if (input.memberId !== actor.memberId && !admin) throw new ForbiddenError('business:activity');
    if (input.ocupacao.trim().length < 2) throw new ValidationError('Diga o que você faz.');
    const cadastroPelaAdministracao = input.memberId !== actor.memberId;
    if (!input.aceitouRegras && !cadastroPelaAdministracao)
      throw new ValidationError('É preciso aceitar as regras de uso do VL6 Business.');
    if (input.pageId) await this.load(ctx, this.deps.pages, 'Página', input.pageId);
    const { aceitouRegras: _aceite, ...dados } = input;

    if (!activityId) {
      const activity: BusinessActivity = {
        ...this.base(ctx),
        ...dados,
        ocupacao: dados.ocupacao.trim(),
        encerrada: false,
        cadastradaPelaAdministracao: cadastroPelaAdministracao,
        aceiteRegrasEm: cadastroPelaAdministracao ? null : this.deps.clock.now(),
      };
      await this.deps.activities.save(activity);
      return activity;
    }
    const atual = await this.load(ctx, this.deps.activities, 'Atividade', activityId);
    if (atual.memberId !== actor.memberId && !admin) throw new ForbiddenError('business:activity');
    const activity = this.touch(ctx, {
      ...atual,
      ...dados,
      memberId: atual.memberId,
      ocupacao: dados.ocupacao.trim(),
      aceiteRegrasEm:
        atual.aceiteRegrasEm ?? (cadastroPelaAdministracao ? null : this.deps.clock.now()),
    });
    await this.deps.activities.save(activity);
    return activity;
  }

  /** "Mudei de trabalho": o vínculo encerrado vira histórico profissional. */
  async endActivity(
    ctx: AuthContext,
    actor: BusinessActor,
    activityId: string,
    fim: string | null,
  ): Promise<BusinessActivity> {
    requirePermission(ctx, READ);
    const atual = await this.load(ctx, this.deps.activities, 'Atividade', activityId);
    if (atual.memberId !== actor.memberId && !this.isAdmin(ctx))
      throw new ForbiddenError('business:activity');
    const activity = this.touch(ctx, {
      ...atual,
      encerrada: true,
      fim: fim ?? monthKey(this.deps.clock.now()),
    });
    await this.deps.activities.save(activity);
    return activity;
  }

  /** Tirar a atividade de vez (o Irmão pode remover o que a Administração cadastrou). */
  async removeActivity(
    ctx: AuthContext,
    actor: BusinessActor,
    activityId: string,
  ): Promise<BusinessActivity> {
    requirePermission(ctx, READ);
    const atual = await this.load(ctx, this.deps.activities, 'Atividade', activityId);
    if (atual.memberId !== actor.memberId && !this.isAdmin(ctx))
      throw new ForbiddenError('business:activity');
    await this.deps.activities.save(
      this.touch(ctx, {
        ...atual,
        deletedAt: this.deps.clock.now(),
        ativo: false,
        status: 'archived',
      }),
    );
    return atual;
  }

  async saveJob(
    ctx: AuthContext,
    actor: BusinessActor,
    input: BusinessJobInput,
    jobId?: string,
  ): Promise<BusinessJob> {
    requirePermission(ctx, READ);
    if (input.titulo.trim().length < 3) throw new ValidationError('Informe o título da vaga.');
    if (input.descricao.trim().length < 10) throw new ValidationError('Descreva a vaga.');
    const temCanal =
      input.candidaturaPortal ||
      input.candidaturaLink ||
      input.candidaturaEmail ||
      input.candidaturaWhatsapp ||
      input.candidaturaOutro;
    if (!temCanal) throw new ValidationError('Escolha ao menos uma forma de candidatura.');
    if (!jobId) {
      const job: BusinessJob = {
        ...this.base(ctx),
        ...input,
        publicadaPorMemberId: actor.memberId,
        encerradaEm: null,
      };
      await this.deps.jobs.save(job);
      return job;
    }
    const atual = await this.load(ctx, this.deps.jobs, 'Vaga', jobId);
    if (atual.publicadaPorMemberId !== actor.memberId && !this.isAdmin(ctx))
      throw new ForbiddenError('business:job');
    const job = this.touch(ctx, { ...atual, ...input });
    await this.deps.jobs.save(job);
    return job;
  }

  async closeJob(ctx: AuthContext, actor: BusinessActor, jobId: string): Promise<BusinessJob> {
    requirePermission(ctx, READ);
    const atual = await this.load(ctx, this.deps.jobs, 'Vaga', jobId);
    if (atual.publicadaPorMemberId !== actor.memberId && !this.isAdmin(ctx))
      throw new ForbiddenError('business:job');
    await this.deps.jobs.save(this.touch(ctx, { ...atual, encerradaEm: this.deps.clock.now() }));
    return atual;
  }

  async apply(
    ctx: AuthContext,
    actor: BusinessActor,
    jobId: string,
    resumeId: string,
    mensagem: string | null,
  ): Promise<BusinessApplication> {
    requirePermission(ctx, READ);
    const job = await this.load(ctx, this.deps.jobs, 'Vaga', jobId);
    if (!job.candidaturaPortal)
      throw new ValidationError('Esta vaga não recebe candidatura pelo Portal.');
    if (job.encerradaEm) throw new ValidationError('Esta vaga já foi encerrada.');
    const resume = await this.load(ctx, this.deps.resumes, 'Currículo', resumeId);
    if (resume.ownerMemberId !== actor.memberId) throw new ForbiddenError('business:resume');
    if (resume.tipo === 'indicado' && !job.aceitaIndicados)
      throw new ValidationError('Esta vaga não aceita indicados dos Irmãos.');
    const existentes = await this.deps.applications.listByTenant(ctx.tenantId);
    const repetida = existentes.find(
      (a) => a.jobId === jobId && a.resumeId === resumeId && a.deletedAt === null,
    );
    if (repetida) return repetida;
    const application: BusinessApplication = {
      ...this.base(ctx),
      jobId,
      resumeId,
      memberId: actor.memberId,
      mensagem: mensagem?.trim() || null,
    };
    await this.deps.applications.save(application);
    return application;
  }

  async saveResume(
    ctx: AuthContext,
    actor: BusinessActor,
    input: BusinessResumeInput,
    resumeId?: string,
  ): Promise<BusinessResume> {
    requirePermission(ctx, READ);
    const now = this.deps.clock.now();
    const { autorizacaoConfirmada, ...dados } = input;
    const atual = resumeId ? await this.load(ctx, this.deps.resumes, 'Currículo', resumeId) : null;
    if (atual && atual.ownerMemberId !== actor.memberId && !this.isAdmin(ctx))
      throw new ForbiddenError('business:resume');
    // Correção pela Administração: quem confirma a autorização e renova o
    // prazo do indicado continua sendo o Irmão que indicou.
    const correcaoDaAdministracao = atual !== null && atual.ownerMemberId !== actor.memberId;
    if (dados.tipo === 'indicado') {
      if (!dados.indicadoNome || dados.indicadoNome.trim().length < 3)
        throw new ValidationError('Informe o nome do indicado.');
      if (!autorizacaoConfirmada && !correcaoDaAdministracao)
        throw new ValidationError('Confirme que a pessoa autorizou o cadastro.');
    }
    const venceEm =
      dados.tipo === 'indicado'
        ? new Date(now.getTime() + INDICADO_VALIDADE_DIAS * 24 * 60 * 60 * 1000)
        : null;

    if (!atual) {
      if (dados.tipo === 'irmao') {
        const todos = await this.deps.resumes.listByTenant(ctx.tenantId);
        const meu = todos.find(
          (r) => r.ownerMemberId === actor.memberId && r.tipo === 'irmao' && r.deletedAt === null,
        );
        if (meu) return this.saveResume(ctx, actor, input, meu.id);
      }
      const resume: BusinessResume = {
        ...this.base(ctx),
        ...dados,
        ownerMemberId: actor.memberId,
        autorizacaoConfirmadaEm: dados.tipo === 'indicado' ? now : null,
        venceEm,
      };
      await this.deps.resumes.save(resume);
      return resume;
    }
    const resume = this.touch(ctx, {
      ...atual,
      ...dados,
      tipo: atual.tipo,
      ownerMemberId: atual.ownerMemberId,
      ...(correcaoDaAdministracao
        ? {
            autorizacaoConfirmadaEm: atual.autorizacaoConfirmadaEm,
            venceEm: atual.venceEm,
          }
        : {
            autorizacaoConfirmadaEm: atual.tipo === 'indicado' ? now : null,
            venceEm: atual.tipo === 'indicado' ? venceEm : null,
          }),
    });
    await this.deps.resumes.save(resume);
    return resume;
  }

  async removeResume(
    ctx: AuthContext,
    actor: BusinessActor,
    resumeId: string,
  ): Promise<BusinessResume> {
    requirePermission(ctx, READ);
    const atual = await this.load(ctx, this.deps.resumes, 'Currículo', resumeId);
    if (atual.ownerMemberId !== actor.memberId && !this.isAdmin(ctx))
      throw new ForbiddenError('business:resume');
    await this.deps.resumes.save(
      this.touch(ctx, {
        ...atual,
        deletedAt: this.deps.clock.now(),
        ativo: false,
        status: 'archived',
      }),
    );
    return atual;
  }

  async report(
    ctx: AuthContext,
    actor: BusinessActor,
    alvoTipo: BusinessReport['alvoTipo'],
    alvoId: string,
    motivo: string,
  ): Promise<void> {
    requirePermission(ctx, READ);
    if (motivo.trim().length < 5) throw new ValidationError('Conte brevemente o motivo.');
    const report: BusinessReport = {
      ...this.base(ctx),
      alvoTipo,
      alvoId,
      motivo: motivo.trim(),
      memberId: actor.memberId,
      resolvidaEm: null,
    };
    await this.deps.reports.save(report);
  }

  async resolveReport(ctx: AuthContext, reportId: string): Promise<void> {
    requirePermission(ctx, ADMIN);
    const atual = await this.load(ctx, this.deps.reports, 'Denúncia', reportId);
    await this.deps.reports.save(this.touch(ctx, { ...atual, resolvidaEm: this.deps.clock.now() }));
  }

  async countStat(ctx: AuthContext, pageId: string, key: BusinessStatKey): Promise<void> {
    requirePermission(ctx, READ);
    await this.deps.stats.increment(ctx.tenantId, pageId, monthKey(this.deps.clock.now()), key);
  }
}

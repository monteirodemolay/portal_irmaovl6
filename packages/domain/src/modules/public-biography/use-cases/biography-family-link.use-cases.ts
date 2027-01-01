import type { AuthContext } from '../../../shared/auth-context';
import { requirePermission } from '../../../shared/auth-context';
import type { IClock, IHasher, IIdGenerator } from '../../../shared/ports';
import { NotFoundError, err, ok, ValidationError, type Result } from '../../../shared/result';
import type { IMemberRepository } from '../../membership/repositories/member.repository';
import type { BiographyFamilySubmission } from '../entities/biography-family-submission.entity';
import type { PublicBiography } from '../entities/public-biography.entity';
import type { IBiographyFamilySubmissionRepository } from '../repositories/biography-family-submission.repository';
import type { IPublicBiographyRepository } from '../repositories/public-biography.repository';
import {
  cleanPublicBiographyInput,
  EMPTY_PUBLIC_BIOGRAPHY_VISIBILITY,
} from '../lib/public-biography-rules';
import { newPublicBiography, uniquePublicBiographySlug } from './save-public-biography.use-case';

/** O link da família vale 30 dias; depois a Administração gera outro. */
export const BIOGRAPHY_FAMILY_LINK_DAYS = 30;

export interface BiographyFamilyDeps {
  submissionRepository: IBiographyFamilySubmissionRepository;
  publicBiographyRepository: IPublicBiographyRepository;
  memberRepository: IMemberRepository;
  clock: IClock;
  idGenerator: IIdGenerator;
  hasher: IHasher;
}

export interface BiographyFamilyFormInput {
  autorNome: string;
  parentesco: string;
  texto: string;
  frase?: string | null;
  nomesFamiliares?: string | null;
  mostrarNomes: boolean;
}

/** Gera o link individual da família (Administração ou Venerável). */
export class CreateBiographyFamilyLinkUseCase {
  constructor(private readonly deps: BiographyFamilyDeps) {}

  async execute(
    ctx: AuthContext,
    memberId: string,
  ): Promise<Result<{ submission: BiographyFamilySubmission; token: string }>> {
    requirePermission(ctx, 'member:update');
    const member = await this.deps.memberRepository.findById(memberId);
    if (!member || member.tenantId !== ctx.tenantId || member.deletedAt) {
      return err(new NotFoundError('Member', memberId));
    }
    const now = this.deps.clock.now();
    // Dois ids aleatórios do Firestore: cerca de 240 bits, impossível de adivinhar.
    const token = `${this.deps.idGenerator.next()}${this.deps.idGenerator.next()}`;
    const submission: BiographyFamilySubmission = {
      id: this.deps.idGenerator.next(),
      tenantId: ctx.tenantId,
      memberId,
      tokenHash: this.deps.hasher.sha256Hex(token),
      expiraEm: new Date(now.getTime() + BIOGRAPHY_FAMILY_LINK_DAYS * 86_400_000),
      situacao: 'aguardando',
      autorNome: null,
      parentesco: null,
      texto: null,
      frase: null,
      nomesFamiliares: null,
      mostrarNomes: false,
      enviadoEm: null,
      revisadoEm: null,
      revisadoPor: null,
      createdAt: now,
      updatedAt: now,
      createdBy: ctx.uid,
      updatedBy: ctx.uid,
      deletedAt: null,
      status: 'active',
      ativo: true,
    };
    await this.deps.submissionRepository.create(submission);
    return ok({ submission, token });
  }
}

export interface BiographyFamilyFormView {
  submissionId: string;
  memberNome: string;
  situacao: BiographyFamilySubmission['situacao'];
  aberto: boolean;
  autorNome: string | null;
  parentesco: string | null;
  texto: string | null;
  frase: string | null;
  nomesFamiliares: string | null;
  mostrarNomes: boolean;
}

async function findOpenByToken(
  deps: BiographyFamilyDeps,
  token: string,
): Promise<BiographyFamilySubmission | null> {
  if (!/^[A-Za-z0-9]{30,80}$/.test(token)) return null;
  const submission = await deps.submissionRepository.findByTokenHash(deps.hasher.sha256Hex(token));
  return submission && !submission.deletedAt ? submission : null;
}

function isOpen(submission: BiographyFamilySubmission, now: Date): boolean {
  return (
    (submission.situacao === 'aguardando' || submission.situacao === 'enviado') &&
    submission.expiraEm.getTime() > now.getTime()
  );
}

/** Abre o formulário da família pelo código do link, sem login. */
export class GetBiographyFamilyFormUseCase {
  constructor(private readonly deps: BiographyFamilyDeps) {}

  async execute(token: string): Promise<Result<BiographyFamilyFormView>> {
    const submission = await findOpenByToken(this.deps, token);
    if (!submission) return err(new NotFoundError('BiographyFamilySubmission', 'link'));
    const member = await this.deps.memberRepository.findById(submission.memberId);
    if (!member || member.deletedAt) return err(new NotFoundError('Member', submission.memberId));
    return ok({
      submissionId: submission.id,
      memberNome: member.nomeCompleto,
      situacao: submission.situacao,
      aberto: isOpen(submission, this.deps.clock.now()),
      autorNome: submission.autorNome,
      parentesco: submission.parentesco,
      texto: submission.texto,
      frase: submission.frase,
      nomesFamiliares: submission.nomesFamiliares,
      mostrarNomes: submission.mostrarNomes,
    });
  }
}

/** A família envia (ou corrige, antes da aprovação) a memória do Irmão. */
export class SubmitBiographyFamilyFormUseCase {
  constructor(private readonly deps: BiographyFamilyDeps) {}

  async execute(token: string, input: BiographyFamilyFormInput): Promise<Result<void>> {
    const submission = await findOpenByToken(this.deps, token);
    const now = this.deps.clock.now();
    if (!submission) return err(new NotFoundError('BiographyFamilySubmission', 'link'));
    if (!isOpen(submission, now)) {
      return err(new ValidationError('Este link não aceita mais envios. Peça outro à Loja.'));
    }
    const cleaned = cleanPublicBiographyInput({
      mostrar: {},
      publicar: false,
      memoria: {
        autorNome: input.autorNome,
        parentesco: input.parentesco,
        texto: input.texto,
        frase: input.frase ?? null,
        nomesFamiliares: input.nomesFamiliares ?? null,
      },
    });
    if (!cleaned.ok) return cleaned;
    const memoria = cleaned.value.memoria;
    if (!memoria.autorNome) return err(new ValidationError('Informe o seu nome.'));
    if (!memoria.parentesco) return err(new ValidationError('Informe o parentesco.'));
    if (!memoria.texto) return err(new ValidationError('Escreva a memória do Irmão.'));
    await this.deps.submissionRepository.update({
      ...submission,
      autorNome: memoria.autorNome,
      parentesco: memoria.parentesco,
      texto: memoria.texto,
      frase: memoria.frase,
      nomesFamiliares: memoria.nomesFamiliares,
      mostrarNomes: input.mostrarNomes === true && Boolean(memoria.nomesFamiliares),
      situacao: 'enviado',
      enviadoEm: now,
      updatedAt: now,
      updatedBy: 'familia',
    });
    return ok(undefined);
  }
}

/**
 * Aprovação do texto da família pela Administração ou pelo Venerável
 * vigente (basta um). Aprovado, vira a "Memória da família" publicada.
 */
export class ReviewBiographyFamilySubmissionUseCase {
  constructor(private readonly deps: BiographyFamilyDeps) {}

  async execute(
    ctx: AuthContext,
    submissionId: string,
    decisao: 'aprovar' | 'recusar' | 'cancelar',
  ): Promise<Result<BiographyFamilySubmission>> {
    requirePermission(ctx, 'member:update');
    const submission = await this.deps.submissionRepository.findById(submissionId);
    if (!submission || submission.tenantId !== ctx.tenantId || submission.deletedAt) {
      return err(new NotFoundError('BiographyFamilySubmission', submissionId));
    }
    const now = this.deps.clock.now();
    if (decisao === 'cancelar') {
      if (submission.situacao !== 'aguardando' && submission.situacao !== 'enviado') {
        return err(new ValidationError('Este link já foi encerrado.'));
      }
      const cancelado = {
        ...submission,
        situacao: 'cancelado' as const,
        updatedAt: now,
        updatedBy: ctx.uid,
      };
      await this.deps.submissionRepository.update(cancelado);
      return ok(cancelado);
    }
    if (submission.situacao !== 'enviado') {
      return err(new ValidationError('A família ainda não enviou o texto deste link.'));
    }
    if (decisao === 'aprovar') {
      const member = await this.deps.memberRepository.findById(submission.memberId);
      if (!member || member.deletedAt) return err(new NotFoundError('Member', submission.memberId));
      const existente = await this.deps.publicBiographyRepository.findByMemberId(
        ctx.tenantId,
        member.id,
      );
      const atual: PublicBiography =
        existente ??
        newPublicBiography(
          ctx,
          member,
          await uniquePublicBiographySlug(
            this.deps.publicBiographyRepository,
            ctx.tenantId,
            member,
          ),
          now,
        );
      const aprovada: PublicBiography = {
        ...atual,
        mostrar: {
          ...EMPTY_PUBLIC_BIOGRAPHY_VISIBILITY,
          // Só a trajetória de quem partiu abre sem o sim do próprio Irmão.
          ...(existente || member.situacao === 'falecido' ? atual.mostrar : {}),
          palavras: true,
          familia: submission.mostrarNomes,
        },
        memoria: {
          texto: submission.texto,
          frase: submission.frase,
          autorNome: submission.autorNome,
          parentesco: submission.parentesco,
          nomesFamiliares: submission.mostrarNomes ? submission.nomesFamiliares : null,
        },
        situacaoPublicacao: 'publicado',
        publicadoEm: atual.publicadoEm ?? now,
        ultimaEdicaoPor: 'familia',
        updatedAt: now,
        updatedBy: ctx.uid,
      };
      if (existente) await this.deps.publicBiographyRepository.update(aprovada);
      else await this.deps.publicBiographyRepository.create(aprovada);
    }
    const revisado: BiographyFamilySubmission = {
      ...submission,
      situacao: decisao === 'aprovar' ? 'aprovado' : 'recusado',
      revisadoEm: now,
      revisadoPor: ctx.uid,
      updatedAt: now,
      updatedBy: ctx.uid,
    };
    await this.deps.submissionRepository.update(revisado);
    return ok(revisado);
  }
}

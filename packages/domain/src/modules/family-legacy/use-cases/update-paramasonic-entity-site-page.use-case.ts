import type { AuthContext } from '../../../shared/auth-context';
import { requirePermission } from '../../../shared/auth-context';
import type { IClock } from '../../../shared/ports';
import { err, NotFoundError, ValidationError, ok, type Result } from '../../../shared/result';
import type { PaginaSiteSituacao, ParamasonicEntity } from '../entities/paramasonic-entity.entity';
import type { IParamasonicEntityRepository } from '../repositories/paramasonic-entity.repository';

export interface UpdateParamasonicEntitySitePageInput {
  titulo: string;
  chamada: string;
  texto: string;
  /** Aceita usuário, arroba ou o endereço completo. */
  instagram: string | null;
  situacao: PaginaSiteSituacao;
  /** Ausente: o brasão fica como está. */
  crestUrl?: string;
}

export interface UpdateParamasonicEntitySitePageDeps {
  paramasonicEntityRepository: IParamasonicEntityRepository;
  clock: IClock;
}

/** `null` para vazio, `undefined` para endereço que não é de um perfil. */
export function usuarioDoInstagram(valor: string | null): string | null | undefined {
  const limpo = (valor ?? '')
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '')
    .replace(/[?#].*$/, '')
    .replace(/\/+$/, '')
    .replace(/^@/, '');
  if (!limpo) return null;
  return /^[A-Za-z0-9._]{1,30}$/.test(limpo) ? limpo : undefined;
}

export function slugDaPaginaSite(titulo: string, emUso: string[]): string {
  const base =
    titulo
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'entidade';
  let slug = base;
  for (let n = 2; emUso.includes(slug); n += 1) slug = `${base}-${n}`;
  return slug;
}

/** Grava a página da entidade no Site, com o brasão quando um novo é enviado. */
export class UpdateParamasonicEntitySitePageUseCase {
  constructor(private readonly deps: UpdateParamasonicEntitySitePageDeps) {}

  async execute(
    ctx: AuthContext,
    entityId: string,
    input: UpdateParamasonicEntitySitePageInput,
  ): Promise<Result<ParamasonicEntity>> {
    requirePermission(ctx, 'paramasonicEntity:manage');

    const existing = await this.deps.paramasonicEntityRepository.findById(entityId);
    if (!existing || existing.tenantId !== ctx.tenantId || existing.deletedAt) {
      return err(new NotFoundError('ParamasonicEntity', entityId));
    }

    const titulo = input.titulo.trim();
    const chamada = input.chamada.trim();
    const texto = input.texto.replace(/\r\n/g, '\n').trim();
    const instagram = usuarioDoInstagram(input.instagram);
    if (!titulo) return err(new ValidationError('Informe o nome que aparece no Site.'));
    if (input.situacao === 'publicado' && (!chamada || !texto)) {
      return err(new ValidationError('Para publicar, preencha a chamada e o texto.'));
    }
    if (instagram === undefined) {
      return err(new ValidationError('Instagram inválido: informe só o usuário, como @lojavl6.'));
    }

    let slug = existing.paginaSite?.slug;
    if (!slug) {
      const todas = await this.deps.paramasonicEntityRepository.listByTenant(ctx.tenantId);
      slug = slugDaPaginaSite(
        titulo,
        todas.flatMap((outra) => (outra.paginaSite ? [outra.paginaSite.slug] : [])),
      );
    }

    const updated: ParamasonicEntity = {
      ...existing,
      crestUrl: input.crestUrl ?? existing.crestUrl,
      paginaSite: { slug, titulo, chamada, texto, instagram, situacao: input.situacao },
      updatedAt: this.deps.clock.now(),
      updatedBy: ctx.uid,
    };
    await this.deps.paramasonicEntityRepository.update(updated);
    return ok(updated);
  }
}

import { describe, expect, it } from 'vitest';
import type { AuthContext } from '../../../shared/auth-context';
import { FixedClock, InMemoryMemberRepository, SequentialIdGenerator } from '../../../test/fakes';
import type { Member } from '../../membership/entities/member.entity';
import type { IBoardTermRepository } from '../../governance/repositories/board-term.repository';
import type { IBoardPositionAssignmentRepository } from '../../governance/repositories/board-position-assignment.repository';
import type { MemberPublication } from '../entities/member-publication.entity';
import type { IMemberPublicationRepository } from '../repositories/member-publication.repository';
import {
  canViewPublicationInPortal,
  isPublicationOnPublicSite,
  publicationExcerpt,
  renderPublicationText,
  type MemberPublicationInput,
} from '../lib/member-publication-rules';
import {
  DecidePublicationSiteUseCase,
  ListMemberPublicationsUseCase,
  ListPublicSitePublicationsUseCase,
  SaveMemberPublicationUseCase,
  SetPublicationSituationUseCase,
  type MemberPublicationDeps,
} from './member-publication.use-cases';

class Pubs implements IMemberPublicationRepository {
  readonly byId = new Map<string, MemberPublication>();
  async findById(id: string) {
    return this.byId.get(id) ?? null;
  }
  async findBySlug(tenantId: string, slug: string) {
    return (
      [...this.byId.values()].find(
        (p) => p.tenantId === tenantId && p.slug === slug && !p.deletedAt,
      ) ?? null
    );
  }
  async listByTenant(tenantId: string) {
    return [...this.byId.values()].filter((p) => p.tenantId === tenantId && !p.deletedAt);
  }
  async listByMember(tenantId: string, memberId: string) {
    return (await this.listByTenant(tenantId)).filter(
      (p) => p.autorMemberId === memberId || p.coautoresMemberIds.includes(memberId),
    );
  }
  async create(p: MemberPublication) {
    this.byId.set(p.id, p);
  }
  async update(p: MemberPublication) {
    this.byId.set(p.id, p);
  }
}

function member(id: string, userId: string, grau: Member['grau']): Member {
  return {
    id,
    tenantId: 't1',
    userId,
    nomeCompleto: `Irmão ${id}`,
    grau,
    situacao: 'ativo',
    deletedAt: null,
    ativo: true,
  } as unknown as Member;
}

const ctx = (uid: string, permissions: string[] = ['memberCentral:update']): AuthContext => ({
  uid,
  tenantId: 't1',
  roleId: 'r',
  permissions: permissions as AuthContext['permissions'],
});

const base: MemberPublicationInput = {
  estante: 'maconico',
  tipo: 'peca_arquitetura',
  titulo: 'A Pedra Bruta',
  formato: 'texto',
  texto: 'Primeiro parágrafo.',
  visibilidade: 'grau',
  grauMinimo: 'companheiro',
};

async function setup(veneravelUid = 'u-ven') {
  const members = new InMemoryMemberRepository();
  await members.create(member('m-apr', 'u-apr', 'aprendiz'));
  await members.create(member('m-comp', 'u-comp', 'companheiro'));
  await members.create(member('m-ven', veneravelUid, 'mestre'));
  const pubs = new Pubs();
  const deps: MemberPublicationDeps = {
    memberPublicationRepository: pubs,
    memberRepository: members,
    boardTermRepository: {
      findActive: async () => ({ id: 'g1' }),
    } as unknown as IBoardTermRepository,
    boardPositionAssignmentRepository: {
      findByGestaoAndCargo: async (_g: string, cargo: string) =>
        cargo === 'veneravel_mestre' ? { memberId: 'm-ven' } : null,
    } as unknown as IBoardPositionAssignmentRepository,
    clock: new FixedClock(new Date('2026-12-21T12:00:00Z')),
    idGenerator: new SequentialIdGenerator(),
  };
  return {
    deps,
    pubs,
    save: new SaveMemberPublicationUseCase(deps),
    decide: new DecidePublicationSiteUseCase(deps),
    list: new ListMemberPublicationsUseCase(deps),
    situacao: new SetPublicationSituationUseCase(deps),
    publico: new ListPublicSitePublicationsUseCase(deps),
  };
}

describe('Publicações dos Irmãos', () => {
  it('grava com o autor do login e esconde de quem não tem o grau', async () => {
    const s = await setup();
    const r = await s.save.execute(ctx('u-comp'), { input: base, publicar: true });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.publication.autorMemberId).toBe('m-comp');
    expect(r.value.publication.slug).toBe('a-pedra-bruta');
    expect(await s.list.forPortal(ctx('u-apr'))).toHaveLength(0);
    expect(await s.list.forPortal(ctx('u-ven'))).toHaveLength(1);
    const get = await s.list.get(ctx('u-apr'), r.value.publication.id);
    expect(get.ok).toBe(false);
  });

  it('rascunho só aparece para o autor', async () => {
    const s = await setup();
    const r = await s.save.execute(ctx('u-comp'), {
      input: { ...base, visibilidade: 'irmaos' },
      publicar: false,
    });
    expect(r.ok && r.value.publication.situacao).toBe('rascunho');
    expect(await s.list.forPortal(ctx('u-ven'))).toHaveLength(0);
    expect(await s.list.own(ctx('u-comp'))).toHaveLength(1);
  });

  it('maçônico no site exige a confirmação de conteúdo não reservado', async () => {
    const s = await setup();
    const r = await s.save.execute(ctx('u-comp'), {
      input: { ...base, visibilidade: 'site' },
      publicar: true,
    });
    expect(r.ok).toBe(false);
  });

  it('site só depois do sim do Venerável; mudança de conteúdo volta para a fila', async () => {
    const s = await setup();
    const input = { ...base, visibilidade: 'site', semConteudoReservado: true };
    const r = await s.save.execute(ctx('u-comp'), { input, publicar: true });
    if (!r.ok) throw r.error;
    expect(r.value.pediuSite).toBe(true);
    const id = r.value.publication.id;
    expect(await s.publico.list('t1')).toHaveLength(0);
    // Irmão comum não aprova.
    expect((await s.decide.execute(ctx('u-apr'), id, 'aprovar')).ok).toBe(false);
    const ok = await s.decide.execute(ctx('u-ven', []), id, 'aprovar');
    expect(ok.ok).toBe(true);
    expect(await s.publico.list('t1')).toHaveLength(1);
    expect(await s.publico.bySlug('t1', 'a-pedra-bruta')).not.toBeNull();
    // Mesmo conteúdo: continua aprovado.
    const igual = await s.save.execute(ctx('u-comp'), { id, input, publicar: true });
    expect(igual.ok && igual.value.publication.site.status).toBe('aprovado');
    // Texto mudou: volta para a fila e sai do site.
    const mudou = await s.save.execute(ctx('u-comp'), {
      id,
      input: { ...input, texto: 'Outro texto.' },
      publicar: true,
    });
    expect(mudou.ok && mudou.value.publication.site.status).toBe('aguardando');
    expect(await s.publico.list('t1')).toHaveLength(0);
  });

  it('Administração aprova; devolver exige motivo e mantém para os Irmãos', async () => {
    const s = await setup();
    const r = await s.save.execute(ctx('u-comp'), {
      input: { ...base, estante: 'geral', tipo: 'artigo', visibilidade: 'site' },
      publicar: true,
    });
    if (!r.ok) throw r.error;
    const admin = ctx('u-admin', ['tenant:manage']);
    expect((await s.decide.execute(admin, r.value.publication.id, 'devolver', '')).ok).toBe(false);
    const dev = await s.decide.execute(
      admin,
      r.value.publication.id,
      'devolver',
      'Revise o título.',
    );
    expect(dev.ok && dev.value.visibilidade).toBe('irmaos');
    expect(dev.ok && dev.value.site.motivo).toBe('Revise o título.');
    expect(await s.list.forPortal(ctx('u-apr'))).toHaveLength(1);
  });

  it('só o autor ou a moderação editam e encerram', async () => {
    const s = await setup();
    const r = await s.save.execute(ctx('u-comp'), { input: base, publicar: true });
    if (!r.ok) throw r.error;
    const id = r.value.publication.id;
    expect((await s.save.execute(ctx('u-ven'), { id, input: base, publicar: true })).ok).toBe(
      false,
    );
    expect((await s.situacao.execute(ctx('u-apr'), id, 'encerrar')).ok).toBe(false);
    const mod = ctx('u-sec', ['memberCentral:manage']);
    const enc = await s.situacao.execute(mod, id, 'encerrar');
    expect(enc.ok && enc.value.situacao).toBe('encerrado');
    expect(await s.list.forPortal(ctx('u-ven'))).toHaveLength(0);
  });

  it('a Gestão lança em nome de um Irmão', async () => {
    const s = await setup();
    const mod = ctx('u-sec', ['memberCentral:manage']);
    const r = await s.save.execute(mod, {
      input: { ...base, visibilidade: 'irmaos' },
      publicar: true,
      autorMemberId: 'm-apr',
    });
    expect(r.ok && r.value.publication.autorMemberId).toBe('m-apr');
    expect(r.ok && r.value.publication.lancadoPor).toBe('gestao');
    expect(
      (await s.save.execute(ctx('u-comp'), { input: base, publicar: true, autorMemberId: 'm-apr' }))
        .ok,
    ).toBe(false);
  });
});

describe('regras puras', () => {
  it('texto do Irmão vira HTML seguro', () => {
    const html = renderPublicationText(
      '## Título\n\nTexto **forte** e *leve* <script>x</script>\n\n> citação\n\n- um\n- dois',
    );
    expect(html).toContain('<h2>Título</h2>');
    expect(html).toContain('<strong>forte</strong>');
    expect(html).toContain('<em>leve</em>');
    expect(html).toContain('&lt;script&gt;');
    expect(html).not.toContain('<script>');
    expect(html).toContain('<blockquote><p>citação</p></blockquote>');
    expect(html).toContain('<ul><li>um</li><li>dois</li></ul>');
  });

  it('resumo sem marcação', () => {
    expect(publicationExcerpt({ subtitulo: null, texto: '## A\n\n**B** c' })).toBe('A B c');
  });

  it('site exige aprovado, publicado e confirmação no maçônico', () => {
    const pub = {
      deletedAt: null,
      situacao: 'publicado',
      visibilidade: 'site',
      estante: 'maconico',
      semConteudoReservado: false,
      site: { status: 'aprovado' },
    } as unknown as MemberPublication;
    expect(isPublicationOnPublicSite(pub)).toBe(false);
    expect(isPublicationOnPublicSite({ ...pub, semConteudoReservado: true })).toBe(true);
    expect(
      canViewPublicationInPortal(
        {
          ...pub,
          visibilidade: 'grau',
          grauMinimo: 'mestre',
          autorMemberId: 'x',
          coautoresMemberIds: [],
        },
        { memberId: 'y', grau: 'companheiro', podeModerar: false },
      ),
    ).toBe(false);
  });
});

import { describe, expect, it } from 'vitest';
import type { AuthContext } from '../../shared/auth-context';
import type { BusinessActivity, BusinessPage, BusinessResume } from './entities';
import {
  canSeeAvailability,
  isResumeActive,
  mergeCategories,
  monthKey,
  pageCompleteness,
  pickRandomPage,
  professionalLine,
  searchPages,
} from './lib';
import { BusinessService, type BusinessPageInput } from './business.service';
import type { IBusinessCrudRepository, IBusinessStatsRepository } from './repositories';

class Mem<T extends { id: string; tenantId: string }> implements IBusinessCrudRepository<T> {
  items = new Map<string, T>();
  async findById(id: string) {
    return this.items.get(id) ?? null;
  }
  async listByTenant(tenantId: string) {
    return [...this.items.values()].filter((i) => i.tenantId === tenantId);
  }
  async save(entity: T) {
    this.items.set(entity.id, entity);
  }
}

const stats: IBusinessStatsRepository = {
  increment: async () => undefined,
  listByPages: async () => [],
  totalsByMonth: async () => [],
};

const membro: AuthContext = {
  uid: 'u1',
  tenantId: 't1',
  roleId: 'membro',
  permissions: ['memberDirectory:read'],
};
const admin: AuthContext = {
  ...membro,
  uid: 'adm',
  permissions: ['memberDirectory:read', 'member:manage'],
};

function makeService() {
  let n = 0;
  const deps = {
    pages: new Mem<BusinessPage>(),
    activities: new Mem<BusinessActivity>(),
    jobs: new Mem<never>() as never,
    applications: new Mem<never>() as never,
    resumes: new Mem<BusinessResume>(),
    reports: new Mem<never>() as never,
    categories: new Mem<never>() as never,
    stats,
    clock: { now: () => new Date('2026-12-18T12:00:00Z') },
    ids: { next: () => `id${++n}` },
  };
  return { service: new BusinessService(deps), deps };
}

function pageInput(over: Partial<BusinessPageInput> = {}): BusinessPageInput {
  return {
    tipo: 'empresa',
    nome: 'Materiais Exemplo',
    categoria: null,
    cidade: 'Rio Verde',
    endereco: null,
    telefone: null,
    whatsapp: null,
    email: null,
    site: null,
    instagram: null,
    facebook: null,
    linkedin: null,
    horario: null,
    sobre: null,
    fundacao: null,
    missao: null,
    diferenciais: null,
    regioesAtendidas: null,
    linhaFornecimento: 'cimento, ferramentas, elétrica',
    cnpj: null,
    razaoSocial: null,
    logoUrl: null,
    catalogoUrl: null,
    catalogoNome: null,
    portfolio: [],
    registros: [],
    equipe: [],
    produtos: [],
    unidades: [],
    beneficio: { percentual: 8, condicao: null, texto: null },
    ...over,
  };
}

describe('VL6 Business: regras puras', () => {
  it('busca pela linha de fornecimento, sem acento', async () => {
    const { service, deps } = makeService();
    await service.savePage(
      membro,
      { memberId: 'm1', nome: 'Ir. Um' },
      pageInput({ linhaFornecimento: 'Elétrica e hidráulica' }),
    );
    const pages = await deps.pages.listByTenant('t1');
    expect(searchPages(pages, [], { termo: 'eletrica' })).toHaveLength(1);
    expect(searchPages(pages, [], { termo: 'madeira' })).toHaveLength(0);
    expect(searchPages(pages, [], { somenteBeneficio: true })).toHaveLength(1);
  });

  it('sorteio nunca escolhe órgão público', async () => {
    const { service, deps } = makeService();
    await service.savePage(
      membro,
      { memberId: 'm1', nome: 'A' },
      pageInput({ tipo: 'orgao', nome: 'Secretaria' }),
    );
    await service.savePage(membro, { memberId: 'm1', nome: 'A' }, pageInput({ nome: 'Loja' }));
    const pages = await deps.pages.listByTenant('t1');
    for (const r of [0, 0.5, 0.99]) expect(pickRandomPage(pages, () => r)?.nome).toBe('Loja');
  });

  it('órgão público não guarda benefício nem produtos', async () => {
    const { service } = makeService();
    const page = await service.savePage(
      membro,
      { memberId: 'm1', nome: 'A' },
      pageInput({
        tipo: 'orgao',
        produtos: [{ id: 'p', nome: 'x', descricao: null, preco: 1, publicado: true }],
      }),
    );
    expect(page.beneficio).toBeNull();
    expect(page.produtos).toEqual([]);
  });

  it('indicador de completude lista o que falta', async () => {
    const { service } = makeService();
    const page = await service.savePage(membro, { memberId: 'm1', nome: 'A' }, pageInput());
    const c = pageCompleteness(page);
    expect(c.percent).toBeGreaterThan(0);
    expect(c.faltando).toContain('portfólio');
  });

  it('linha profissional do aposentado', () => {
    expect(professionalLine('Engenheiro Agrônomo', 'aposentado', [])).toBe(
      'Aposentado · Engenheiro Agrônomo',
    );
  });

  it('categorias sem repetir', () => {
    const lista = mergeCategories(['construcao civil', 'Pet shop']);
    expect(lista.filter((c) => c.toLowerCase().includes('constru'))).toHaveLength(1);
    expect(lista).toContain('Pet shop');
  });

  it('mês no fuso de Brasília', () => {
    expect(monthKey(new Date('2027-01-01T02:00:00Z'))).toBe('2026-12');
  });
});

describe('VL6 Business: posse e permissões', () => {
  it('outro Irmão sem vínculo não edita a página', async () => {
    const { service } = makeService();
    const page = await service.savePage(membro, { memberId: 'm1', nome: 'Um' }, pageInput());
    const outro = { ...membro, uid: 'u2' };
    await expect(
      service.savePage(
        outro,
        { memberId: 'm2', nome: 'Dois' },
        pageInput({ nome: 'Novo nome' }),
        page.id,
      ),
    ).rejects.toThrow();
  });

  it('Irmão com atividade ativa na página edita; Administração também', async () => {
    const { service } = makeService();
    const page = await service.savePage(membro, { memberId: 'm1', nome: 'Um' }, pageInput());
    const outro = { ...membro, uid: 'u2' };
    await service.saveActivity(
      outro,
      { memberId: 'm2', nome: 'Dois' },
      {
        memberId: 'm2',
        pageId: page.id,
        como: 'empregado',
        ocupacao: 'Vendedor',
        ocupacaoCbo: null,
        funcao: null,
        setor: null,
        unidadeId: null,
        locais: [],
        registroProfissional: null,
        especialidades: null,
        convenios: null,
        familiarNome: null,
        telefonePessoalVisivel: false,
        inicio: null,
        fim: null,
        aceitouRegras: true,
      },
    );
    const editada = await service.savePage(
      outro,
      { memberId: 'm2', nome: 'Dois' },
      pageInput({ nome: 'Novo' }),
      page.id,
    );
    expect(editada.nome).toBe('Novo');
    expect(editada.atualizadaPorNome).toBe('Dois');
    await service.savePage(
      admin,
      { memberId: 'adm', nome: 'Adm' },
      pageInput({ nome: 'Adm' }),
      page.id,
    );
  });

  it('atividade exige aceite das regras, exceto cadastro pela Administração', async () => {
    const { service } = makeService();
    const base = {
      pageId: null,
      como: 'liberal' as const,
      ocupacao: 'Advogado',
      ocupacaoCbo: '2410-05',
      funcao: null,
      setor: null,
      unidadeId: null,
      locais: [],
      registroProfissional: null,
      especialidades: null,
      convenios: null,
      familiarNome: null,
      telefonePessoalVisivel: false,
      inicio: null,
      fim: null,
    };
    await expect(
      service.saveActivity(
        membro,
        { memberId: 'm1', nome: 'Um' },
        { ...base, memberId: 'm1', aceitouRegras: false },
      ),
    ).rejects.toThrow('regras');
    await expect(
      service.saveActivity(
        membro,
        { memberId: 'm1', nome: 'Um' },
        { ...base, memberId: 'm9', aceitouRegras: true },
      ),
    ).rejects.toThrow();
    const pelaAdm = await service.saveActivity(
      admin,
      { memberId: 'adm', nome: 'Adm' },
      { ...base, memberId: 'm9', aceitouRegras: false },
    );
    expect(pelaAdm.cadastradaPelaAdministracao).toBe(true);
    const encerrada = await service.endActivity(
      admin,
      { memberId: 'adm', nome: 'Adm' },
      pelaAdm.id,
      null,
    );
    expect(encerrada.encerrada).toBe(true);
    expect(encerrada.fim).toBe('2026-12');
  });

  it('indicado exige autorização e vence em 90 dias', async () => {
    const { service } = makeService();
    const input = {
      tipo: 'indicado' as const,
      indicadoNome: 'Sobrinho Exemplo',
      indicadoParentesco: 'Sobrinho',
      titulo: null,
      resumo: null,
      disponibilidade: 'disponivel' as const,
      visibilidadeDisponibilidade: 'irmaos' as const,
      areasInteresse: null,
      cidadesInteresse: null,
      modalidadeInteresse: null,
      formacao: [],
      complementar: [],
      atuacao: [],
      idiomas: [],
      areas: [],
      aptidoes: [],
      producoes: [],
      infoAdicionais: null,
      lattesUrl: null,
      arquivoUrl: null,
      arquivoNome: null,
    };
    await expect(service.saveResume(membro, { memberId: 'm1', nome: 'Um' }, input)).rejects.toThrow(
      'autorizou',
    );
    const r = await service.saveResume(
      membro,
      { memberId: 'm1', nome: 'Um' },
      { ...input, autorizacaoConfirmada: true },
    );
    expect(isResumeActive(r, new Date('2027-03-01T00:00:00Z'))).toBe(true);
    expect(isResumeActive(r, new Date('2027-03-30T00:00:00Z'))).toBe(false);
    expect(canSeeAvailability({ ...r, visibilidadeDisponibilidade: 'recrutadores' }, false)).toBe(
      false,
    );

    // Correção pela Administração: não renova o prazo nem troca de dono.
    const corrigido = await service.saveResume(
      admin,
      { memberId: 'm9', nome: 'Administração' },
      { ...input, titulo: 'Corrigido' },
      r.id,
    );
    expect(corrigido).toMatchObject({
      titulo: 'Corrigido',
      ownerMemberId: 'm1',
      venceEm: r.venceEm,
      autorizacaoConfirmadaEm: r.autorizacaoConfirmadaEm,
    });
    await expect(
      service.saveResume(membro, { memberId: 'm2', nome: 'Dois' }, input, r.id),
    ).rejects.toThrow();
  });
});

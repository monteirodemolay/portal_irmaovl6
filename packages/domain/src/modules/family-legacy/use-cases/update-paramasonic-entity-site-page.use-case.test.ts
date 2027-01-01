import { describe, expect, it } from 'vitest';
import type { AuthContext } from '../../../shared/auth-context';
import {
  FixedClock,
  InMemoryParamasonicEntityRepository,
  SequentialIdGenerator,
} from '../../../test/fakes';
import { CreateParamasonicEntityUseCase } from './create-paramasonic-entity.use-case';
import {
  UpdateParamasonicEntitySitePageUseCase,
  usuarioDoInstagram,
} from './update-paramasonic-entity-site-page.use-case';

const ctx: AuthContext = {
  uid: 'admin-1',
  tenantId: 't1',
  roleId: 'r1',
  permissions: ['paramasonicEntity:manage'],
};
const pagina = {
  titulo: 'Filhas de Jó',
  chamada: 'Chamada',
  texto: 'Um.\r\n\r\nDois.',
  instagram: '@bethel08go',
  situacao: 'publicado' as const,
};

async function cenario() {
  const repo = new InMemoryParamasonicEntityRepository();
  const clock = new FixedClock(new Date('2027-01-01T00:00:00Z'));
  const criar = new CreateParamasonicEntityUseCase({
    paramasonicEntityRepository: repo,
    clock,
    idGenerator: new SequentialIdGenerator(),
  });
  const ids: string[] = [];
  for (const name of ['Bethel', 'Outra']) {
    const r = await criar.execute(ctx, {
      kind: 'jobs_daughters',
      name,
      shortName: name,
      unitNumber: null,
      parentUnitName: 'Loja',
      situacao: 'ativa',
      modules: { people: true, agenda: true, content: true },
    });
    if (!r.ok) throw new Error('setup');
    ids.push(r.value.id);
  }
  return {
    repo,
    ids,
    useCase: new UpdateParamasonicEntitySitePageUseCase({
      paramasonicEntityRepository: repo,
      clock,
    }),
  };
}

describe('UpdateParamasonicEntitySitePageUseCase', () => {
  it('cria o endereço pelo nome, sem acento, e o mantém quando o nome muda', async () => {
    const { useCase, ids, repo } = await cenario();
    await useCase.execute(ctx, ids[0]!, { ...pagina, crestUrl: 'https://x/brasao.png' });
    await useCase.execute(ctx, ids[0]!, { ...pagina, titulo: 'Bethel 08', situacao: 'rascunho' });
    const salva = await repo.findById(ids[0]!);
    expect(salva?.paginaSite).toEqual({
      slug: 'filhas-de-jo',
      titulo: 'Bethel 08',
      chamada: 'Chamada',
      texto: 'Um.\n\nDois.',
      instagram: 'bethel08go',
      situacao: 'rascunho',
    });
    expect(salva?.crestUrl).toBe('https://x/brasao.png');
  });

  it('não repete endereço já usado por outra entidade', async () => {
    const { useCase, ids, repo } = await cenario();
    await useCase.execute(ctx, ids[0]!, pagina);
    await useCase.execute(ctx, ids[1]!, pagina);
    expect((await repo.findById(ids[1]!))?.paginaSite?.slug).toBe('filhas-de-jo-2');
  });

  it('só publica com chamada e texto, mas guarda rascunho incompleto', async () => {
    const { useCase, ids } = await cenario();
    expect((await useCase.execute(ctx, ids[0]!, { ...pagina, texto: ' ' })).ok).toBe(false);
    expect(
      (await useCase.execute(ctx, ids[0]!, { ...pagina, texto: ' ', situacao: 'rascunho' })).ok,
    ).toBe(true);
  });

  it('recusa outro tenant e quem não tem permissão', async () => {
    const { useCase, ids } = await cenario();
    expect((await useCase.execute({ ...ctx, tenantId: 't2' }, ids[0]!, pagina)).ok).toBe(false);
    await expect(
      useCase.execute({ ...ctx, permissions: ['paramasonicEntity:read'] }, ids[0]!, pagina),
    ).rejects.toThrow();
  });
});

describe('usuarioDoInstagram', () => {
  it('aceita usuário, arroba e endereço, e recusa o resto', () => {
    expect(usuarioDoInstagram('caprioverde350')).toBe('caprioverde350');
    expect(usuarioDoInstagram('https://www.instagram.com/bethel08go/?hl=pt')).toBe('bethel08go');
    expect(usuarioDoInstagram('  ')).toBeNull();
    expect(usuarioDoInstagram('javascript:alert(1)')).toBeUndefined();
  });
});

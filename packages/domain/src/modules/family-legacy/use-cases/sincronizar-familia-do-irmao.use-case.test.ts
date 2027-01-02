import { describe, expect, it } from 'vitest';
import type { AuthContext } from '../../../shared/auth-context';
import {
  FixedClock,
  InMemoryFamilyPersonRepository,
  InMemoryFamilyRelationshipRepository,
  InMemoryMemberRepository,
  InMemoryParamasonicEntityMemberRepository,
} from '../../../test/fakes';
import type { Member } from '../../membership/entities/member.entity';
import type { FamilyPerson } from '../entities/family-person.entity';
import type { FamilyRelationship } from '../entities/family-relationship.entity';
import type { ParamasonicEntityMember } from '../entities/paramasonic-entity-member.entity';
import { SincronizarFamiliaDoIrmaoUseCase } from './sincronizar-familia-do-irmao.use-case';

const irmao: AuthContext = { uid: 'u1', tenantId: 't1', roleId: 'r', permissions: [] };
const data = (iso: string) => new Date(`${iso}T12:00:00Z`);

async function cenario(membro: object, pessoas: (Partial<FamilyPerson> & { laco: string })[]) {
  const memberRepository = new InMemoryMemberRepository();
  const familyPersonRepository = new InMemoryFamilyPersonRepository();
  const familyRelationshipRepository = new InMemoryFamilyRelationshipRepository();
  const paramasonicEntityMemberRepository = new InMemoryParamasonicEntityMemberRepository();
  await memberRepository.create({
    id: 'm1',
    tenantId: 't1',
    userId: 'u1',
    estadoCivil: 'casado',
    conjugeNome: null,
    conjugeDataNascimento: null,
    filhos: [],
    deletedAt: null,
    ...membro,
  } as unknown as Member);
  await paramasonicEntityMemberRepository.create({
    id: 'i1',
    tenantId: 't1',
    nomeCompleto: 'Nome antigo',
    conjugeDeMemberId: 'm1',
    deletedAt: null,
  } as unknown as ParamasonicEntityMember);
  for (const { laco, ...p } of pessoas) {
    await familyPersonRepository.create({
      tenantId: 't1',
      dataNascimento: null,
      lifeStatus: 'living',
      visibility: 'members',
      managedByMemberId: 'm1',
      deletedAt: null,
      ...p,
    } as FamilyPerson);
    await familyRelationshipRepository.create({
      id: `l-${p.id}`,
      tenantId: 't1',
      fromKind: 'member',
      fromId: 'm1',
      toKind: 'familyPerson',
      toId: p.id,
      relationKind: laco,
      deletedAt: null,
    } as FamilyRelationship);
  }
  const caso = new SincronizarFamiliaDoIrmaoUseCase({
    memberRepository,
    familyPersonRepository,
    familyRelationshipRepository,
    paramasonicEntityMemberRepository,
    clock: new FixedClock(new Date('2027-01-02T00:00:00Z')),
  });
  return {
    sincronizar: (vale: 'cadastro' | 'ficha', personId?: string, ctx = irmao) =>
      caso.execute(ctx, { memberId: 'm1', vale, personId }),
    membro: async () => (await memberRepository.findById('m1'))!,
    pessoa: async (id: string) => (await familyPersonRepository.findById(id))!,
    integrante: async () => (await paramasonicEntityMemberRepository.findById('i1'))!.nomeCompleto,
  };
}

const ana = { id: 'f', nome: 'Ana Exemplo', aniversarioDia: 3, aniversarioMes: 4 };

describe('SincronizarFamiliaDoIrmaoUseCase', () => {
  it('a edição do cadastro chega à ficha, com o ano do filho preservado, e à Fraternidade', async () => {
    const c = await cenario(
      { conjugeNome: 'Maria Nova', filhos: [{ ...ana, familyPersonId: 'p2', nome: 'Ana Nova' }] },
      [
        { id: 'p1', nomeCompleto: 'Maria', laco: 'spouse_of' },
        {
          id: 'p2',
          nomeCompleto: 'Ana Exemplo',
          dataNascimento: data('2010-04-09'),
          visibility: 'private',
          laco: 'parent_of',
        },
      ],
    );
    await c.sincronizar('cadastro');
    expect((await c.pessoa('p1')).nomeCompleto).toBe('Maria Nova');
    expect(await c.pessoa('p2')).toMatchObject({
      nomeCompleto: 'Ana Nova',
      dataNascimento: data('2010-04-03'),
    });
    expect(await c.integrante()).toBe('Maria Nova');
  });

  it('a edição da ficha chega ao cadastro', async () => {
    const c = await cenario({ conjugeNome: 'Maria', filhos: [ana] }, [
      {
        id: 'p1',
        nomeCompleto: 'Maria Certa',
        dataNascimento: data('1980-05-06'),
        laco: 'spouse_of',
      },
      {
        id: 'p2',
        nomeCompleto: 'ana exemplo',
        dataNascimento: data('2010-04-09'),
        laco: 'parent_of',
      },
    ]);
    await c.sincronizar('ficha', 'p1');
    await c.sincronizar('ficha', 'p2');
    expect(await c.membro()).toMatchObject({
      conjugeNome: 'Maria Certa',
      conjugeDataNascimento: data('1980-05-06'),
      filhos: [{ id: 'f', nome: 'ana exemplo', aniversarioDia: 9, familyPersonId: 'p2' }],
    });
  });

  it('completa o cadastro com o que só a ficha tinha, sem repetir nem expor a privada', async () => {
    const c = await cenario({}, [
      {
        id: 'p1',
        nomeCompleto: 'Maria',
        dataNascimento: data('1980-05-06'),
        visibility: 'private',
        laco: 'spouse_of',
      },
      {
        id: 'p2',
        nomeCompleto: 'Bia',
        dataNascimento: data('2000-04-09'),
        sexo: 'feminino',
        laco: 'parent_of',
      },
      { id: 'p3', nomeCompleto: 'Sem data', laco: 'parent_of' },
      { id: 'p4', nomeCompleto: 'Neto', dataNascimento: data('2000-04-09'), laco: 'sibling_of' },
    ]);
    await c.sincronizar('ficha');
    const r = await c.sincronizar('ficha');
    expect(r.ok && r.value).toEqual({ cadastro: false, fichas: 0, discordam: 0 });
    const m = await c.membro();
    expect(m.conjugeNome).toBeNull();
    expect(
      m.filhos.map((f) => `${f.nome} ${f.aniversarioDia}/${f.aniversarioMes} ${f.sexo}`),
    ).toEqual(['Bia 9/4 F']);
  });

  it('na passagem única, o que discorda é contado e não muda', async () => {
    const c = await cenario({ conjugeNome: 'Maria', filhos: [ana] }, [
      {
        id: 'p2',
        nomeCompleto: 'Ana Exemplo',
        dataNascimento: data('2010-04-09'),
        laco: 'parent_of',
      },
    ]);
    const r = await c.sincronizar('ficha');
    expect(r.ok && r.value.discordam).toBe(1);
    expect((await c.pessoa('p2')).dataNascimento).toEqual(data('2010-04-09'));
    expect((await c.membro()).filhos[0]).toMatchObject({ aniversarioDia: 3 });
  });

  it('o mesmo dia gravado em horas diferentes não é discordância', async () => {
    const c = await cenario(
      { conjugeNome: 'Maria', conjugeDataNascimento: new Date('1980-05-06T00:00:00Z') },
      [
        {
          id: 'p1',
          nomeCompleto: 'Maria',
          dataNascimento: data('1980-05-06'),
          laco: 'spouse_of',
        },
      ],
    );
    const r = await c.sincronizar('ficha');
    expect(r.ok && r.value).toEqual({ cadastro: false, fichas: 0, discordam: 0 });
  });

  it('filho retirado do cadastro não volta ao salvar o cadastro', async () => {
    const c = await cenario({}, [
      { id: 'p2', nomeCompleto: 'Bia', dataNascimento: data('2000-04-09'), laco: 'parent_of' },
    ]);
    await c.sincronizar('cadastro');
    expect((await c.membro()).filhos).toEqual([]);
  });

  it('não devolve a cunhada a quem se divorciou, nem escolhe entre dois laços', async () => {
    const maria = { id: 'p1', nomeCompleto: 'Maria', laco: 'spouse_of' };
    const divorciado = await cenario({ estadoCivil: 'divorciado' }, [maria]);
    await divorciado.sincronizar('ficha');
    expect((await divorciado.membro()).conjugeNome).toBeNull();
    const dois = await cenario({ conjugeNome: 'Joana' }, [
      maria,
      { ...maria, id: 'p2', nomeCompleto: 'Joana' },
    ]);
    await dois.sincronizar('cadastro');
    expect((await dois.pessoa('p1')).nomeCompleto).toBe('Maria');
  });

  it('outro Irmão sem permissão não altera', async () => {
    const c = await cenario({}, []);
    expect((await c.sincronizar('cadastro', undefined, { ...irmao, uid: 'x' })).ok).toBe(false);
  });
});

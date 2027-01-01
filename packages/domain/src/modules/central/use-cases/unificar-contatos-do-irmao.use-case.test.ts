import { describe, expect, it } from 'vitest';
import type { AuthContext } from '../../../shared/auth-context';
import {
  FixedClock,
  InMemoryMemberCentralProfileRepository,
  InMemoryMemberRepository,
  SequentialIdGenerator,
} from '../../../test/fakes';
import type { Member } from '../../membership/entities/member.entity';
import {
  contatoParaGravar,
  contatosDoIrmao,
  mesmoContato,
  type DadoDeContato,
} from '../lib/contatos-do-irmao';
import type { MemberCentralProfile } from '../entities/member-central-profile.entity';
import { UnificarContatosDoIrmaoUseCase } from './unificar-contatos-do-irmao.use-case';

const ctx: AuthContext = {
  uid: 'admin-1',
  tenantId: 't1',
  roleId: 'r1',
  permissions: ['member:update', 'memberCentral:manage'],
};
const vazio = { instagram: null, facebook: null, linkedin: null };

async function cenario(irmao: object, links?: object, apresentacao: string | null = null) {
  const memberRepository = new InMemoryMemberRepository();
  const memberCentralProfileRepository = new InMemoryMemberCentralProfileRepository();
  await memberRepository.create({
    id: 'm1',
    tenantId: 't1',
    nomeCompleto: 'Irmão Exemplo',
    whatsapp: null,
    biografia: null,
    redesSociais: vazio,
    deletedAt: null,
    ...irmao,
  } as unknown as Member);
  if (links) {
    await memberCentralProfileRepository.create({
      id: 'p1',
      tenantId: 't1',
      memberId: 'm1',
      apresentacao,
      externalLinks: { whatsapp: null, lattes: null, site: null, ...vazio, ...links },
      deletedAt: null,
    } as unknown as MemberCentralProfile);
  }
  const useCase = new UnificarContatosDoIrmaoUseCase({
    memberRepository,
    memberCentralProfileRepository,
    clock: new FixedClock(new Date('2027-01-02T00:00:00Z')),
    idGenerator: new SequentialIdGenerator(),
  });
  const executar = async (pedido: { dado?: DadoDeContato; escolha?: 'atual' | 'antigo' } = {}) => {
    const r = await useCase.execute(ctx, { memberId: 'm1', ...pedido });
    if (!r.ok) throw r.error;
    return r.value;
  };
  const ler = async () => ({
    irmao: (await memberRepository.findById('m1'))!,
    perfil: await memberCentralProfileRepository.findByMemberId('t1', 'm1'),
  });
  return { executar, ler };
}

describe('UnificarContatosDoIrmaoUseCase', () => {
  it('leva o antigo para o perfil, cria o perfil que falta e guarda o registro antigo', async () => {
    const { executar, ler } = await cenario({
      biografia: 'Texto',
      redesSociais: { ...vazio, instagram: '@exemplo' },
    });
    expect((await executar()).unidos).toEqual(['instagram', 'apresentacao']);
    const { irmao, perfil } = await ler();
    expect(perfil?.externalLinks.instagram).toBe('https://instagram.com/exemplo');
    expect(perfil?.apresentacao).toBe('Texto');
    expect(irmao.redesSociais.instagram).toBe('@exemplo');
    expect(irmao.biografia).toBe('Texto');
    expect((await executar()).unidos).toEqual([]);
  });

  it('o WhatsApp das redes passa para o contato', async () => {
    const { executar, ler } = await cenario({}, { whatsapp: '64999990000' });
    await executar();
    expect((await ler()).irmao.whatsapp).toBe('64999990000');
  });

  it('não muda o que discorda sem escolha, e respeita a escolha', async () => {
    const { executar, ler } = await cenario(
      { redesSociais: { ...vazio, instagram: 'antigo', linkedin: 'antigo' } },
      { instagram: 'https://instagram.com/novo', linkedin: 'https://linkedin.com/in/novo' },
    );
    expect(await executar()).toMatchObject({
      unidos: [],
      paraDecidir: ['instagram', 'linkedin'],
    });
    expect((await ler()).irmao.dadosUnificados).toBeUndefined();
    await executar({ dado: 'instagram', escolha: 'antigo' });
    await executar({ dado: 'linkedin', escolha: 'atual' });
    const { perfil } = await ler();
    expect(perfil?.externalLinks.instagram).toBe('https://instagram.com/antigo');
    expect(perfil?.externalLinks.linkedin).toBe('https://linkedin.com/in/novo');
  });

  it('endereço que não serve fica para correção e continua na reserva', async () => {
    const { executar, ler } = await cenario({
      redesSociais: { ...vazio, facebook: 'Fulano de Tal' },
    });
    expect((await executar()).invalidos).toEqual(['facebook']);
    const { irmao, perfil } = await ler();
    expect(contatosDoIrmao(irmao, perfil).facebook).toBe('Fulano de Tal');
  });

  it('depois de unido, apagar no perfil não traz o antigo de volta', () => {
    const irmao = { whatsapp: null, biografia: 'Antiga', redesSociais: vazio };
    expect(contatosDoIrmao(irmao, null).apresentacao).toBe('Antiga');
    expect(
      contatosDoIrmao({ ...irmao, dadosUnificados: ['apresentacao'] }, null).apresentacao,
    ).toBeNull();
  });

  it('reconhece formas diferentes do mesmo endereço', () => {
    expect(mesmoContato('instagram', 'https://www.instagram.com/Exemplo/?hl=pt', '@exemplo')).toBe(
      true,
    );
    expect(mesmoContato('whatsapp', '(64) 99999-0000', '5564999990000')).toBe(true);
    expect(contatoParaGravar('instagram', 'www.instagram.com/exemplo')).toBe(
      'https://instagram.com/exemplo',
    );
    expect(contatoParaGravar('facebook', 'fb.com/exemplo')).toBe('https://fb.com/exemplo');
    expect(contatoParaGravar('linkedin', 'exemplo')).toBe('https://linkedin.com/in/exemplo');
  });
});

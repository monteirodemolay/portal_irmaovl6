import { describe, expect, it } from 'vitest';
import type { AuthContext } from '../../../shared/auth-context';
import {
  FakeHasher,
  FixedClock,
  InMemoryMemberRepository,
  InMemoryMemberSituationRecordRepository,
  InMemoryMemberTitleRepository,
  SequentialIdGenerator,
} from '../../../test/fakes';
import type { Member } from '../../membership/entities/member.entity';
import type { BiographyFamilySubmission } from '../entities/biography-family-submission.entity';
import type { PublicBiography } from '../entities/public-biography.entity';
import type { IBiographyFamilySubmissionRepository } from '../repositories/biography-family-submission.repository';
import type { IPublicBiographyRepository } from '../repositories/public-biography.repository';
import { publicBiographySlug } from '../lib/public-biography-rules';
import { SavePublicBiographyUseCase } from './save-public-biography.use-case';
import {
  CreateBiographyFamilyLinkUseCase,
  GetBiographyFamilyFormUseCase,
  ReviewBiographyFamilySubmissionUseCase,
  SubmitBiographyFamilyFormUseCase,
} from './biography-family-link.use-cases';
import {
  CreateHistoricalVenerableMembersUseCase,
  ListHistoricalVenerableMembersUseCase,
} from './create-historical-venerable-members.use-case';

class Bios implements IPublicBiographyRepository {
  readonly byId = new Map<string, PublicBiography>();
  async findById(id: string) {
    return this.byId.get(id) ?? null;
  }
  async findByMemberId(tenantId: string, memberId: string) {
    const bio = this.byId.get(memberId);
    return bio && bio.tenantId === tenantId ? bio : null;
  }
  async listByTenant(tenantId: string) {
    return [...this.byId.values()].filter((bio) => bio.tenantId === tenantId);
  }
  async create(bio: PublicBiography) {
    this.byId.set(bio.id, bio);
  }
  async update(bio: PublicBiography) {
    this.byId.set(bio.id, bio);
  }
}

class Submissions implements IBiographyFamilySubmissionRepository {
  readonly byId = new Map<string, BiographyFamilySubmission>();
  async findById(id: string) {
    return this.byId.get(id) ?? null;
  }
  async findByTokenHash(hash: string) {
    return [...this.byId.values()].find((s) => s.tokenHash === hash) ?? null;
  }
  async listByMemberId(tenantId: string, memberId: string) {
    return [...this.byId.values()].filter(
      (s) => s.tenantId === tenantId && s.memberId === memberId,
    );
  }
  async listByTenant(tenantId: string) {
    return [...this.byId.values()].filter((s) => s.tenantId === tenantId);
  }
  async create(s: BiographyFamilySubmission) {
    this.byId.set(s.id, s);
  }
  async update(s: BiographyFamilySubmission) {
    this.byId.set(s.id, s);
  }
}

/** Ids no formato do Firestore: só letras e números, 20 caracteres. */
class AlnumIds extends SequentialIdGenerator {
  private n = 0;
  override next() {
    this.n += 1;
    return `abcdefghij${String(this.n).padStart(10, '0')}`;
  }
}

/** Hash que distingue códigos diferentes (o FakeHasher só olha o tamanho). */
class TextHasher extends FakeHasher {
  override sha256Hex(input: string) {
    return `h:${input}`;
  }
}

const admin: AuthContext = {
  uid: 'admin',
  tenantId: 't1',
  roleId: 'r',
  permissions: ['member:update', 'member:create'],
};
const irmao: AuthContext = {
  uid: 'user-1',
  tenantId: 't1',
  roleId: 'r',
  permissions: ['member:read'],
};

function buildMember(overrides: Partial<Member> = {}): Member {
  return {
    id: 'm1',
    tenantId: 't1',
    userId: 'user-1',
    nomeCompleto: 'José Ribamar Ferreira',
    fotoUrl: null,
    email: null,
    telefone: null,
    whatsapp: null,
    endereco: null,
    dataNascimento: null,
    dataIniciacao: null,
    dataElevacao: null,
    dataExaltacao: null,
    cim: null,
    grau: 'mestre',
    cargoAtualId: null,
    situacao: 'ativo',
    lojaId: 't1',
    potencia: 'GLEG',
    profissao: null,
    empresa: null,
    estadoCivil: null,
    conjugeNome: null,
    conjugeDataNascimento: null,
    conjugeAniversarioDia: null,
    conjugeAniversarioMes: null,
    filhos: [],
    biografia: null,
    redesSociais: { instagram: null, facebook: null, linkedin: null },
    observacoes: null,
    autorizaDivulgacaoExterna: false,
    dataFalecimento: null,
    mensagemHomenagem: null,
    createdAt: new Date('2025-01-01'),
    updatedAt: new Date('2025-01-01'),
    createdBy: 'admin',
    updatedBy: 'admin',
    deletedAt: null,
    status: 'active',
    ativo: true,
    ...overrides,
  };
}

async function setup(member: Member = buildMember(), mestreInstalado = true) {
  const members = new InMemoryMemberRepository();
  await members.create(member);
  const titles = new InMemoryMemberTitleRepository();
  if (mestreInstalado) {
    await titles.create({
      id: 't-1',
      tenantId: 't1',
      memberId: member.id,
      titulo: 'mestre_instalado',
      tituloOutro: null,
      dataConcessao: null,
      fundamento: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      createdBy: 'admin',
      updatedBy: 'admin',
      deletedAt: null,
      status: 'active',
      ativo: true,
    });
  }
  const bios = new Bios();
  const submissions = new Submissions();
  const clock = new FixedClock(new Date('2026-12-20T12:00:00Z'));
  const idGenerator = new AlnumIds();
  const familyDeps = {
    submissionRepository: submissions,
    publicBiographyRepository: bios,
    memberRepository: members,
    clock,
    idGenerator,
    hasher: new TextHasher(),
  };
  return {
    members,
    bios,
    submissions,
    save: new SavePublicBiographyUseCase({
      publicBiographyRepository: bios,
      memberRepository: members,
      memberTitleRepository: titles,
      clock,
    }),
    createLink: new CreateBiographyFamilyLinkUseCase(familyDeps),
    getForm: new GetBiographyFamilyFormUseCase(familyDeps),
    submit: new SubmitBiographyFamilyFormUseCase(familyDeps),
    review: new ReviewBiographyFamilySubmissionUseCase(familyDeps),
    historyDeps: {
      memberRepository: members,
      situationRecordRepository: new InMemoryMemberSituationRecordRepository(),
      clock,
      idGenerator,
    },
  };
}

describe('Biografia pública', () => {
  it('monta o endereço pelo nome, sem acento', () => {
    expect(publicBiographySlug('José Ribamar Ferreira')).toBe('jose-ribamar-ferreira');
  });

  it('o Mestre Instalado vivo publica a própria biografia sem aprovação', async () => {
    const t = await setup();
    const result = await t.save.execute(
      irmao,
      { mostrar: { palavras: true }, quemSou: '  Filho de agricultores.  ', publicar: true },
      { modo: 'irmao' },
    );
    expect(result.ok).toBe(true);
    const bio = t.bios.byId.get('m1')!;
    expect(bio.situacaoPublicacao).toBe('publicado');
    expect(bio.quemSou).toBe('Filho de agricultores.');
    expect(bio.mostrar).toEqual({
      datas: false,
      loja: false,
      maconica: false,
      vida: false,
      palavras: true,
      familia: false,
    });
    expect(bio.slug).toBe('jose-ribamar-ferreira');
  });

  it('quem não é Mestre Instalado não grava pelo Editar perfil', async () => {
    const t = await setup(buildMember(), false);
    const result = await t.save.execute(irmao, { mostrar: {}, publicar: true }, { modo: 'irmao' });
    expect(result.ok).toBe(false);
  });

  it('recusa resposta acima de 600 letras', async () => {
    const t = await setup();
    const result = await t.save.execute(
      irmao,
      { mostrar: {}, quemSou: 'a'.repeat(601), publicar: false },
      { modo: 'irmao' },
    );
    expect(result.ok).toBe(false);
  });

  it('o Irmão não apaga a memória escrita pela Loja', async () => {
    const t = await setup();
    await t.save.execute(
      admin,
      { mostrar: {}, memoria: { texto: 'Texto da Loja' }, publicar: false },
      { modo: 'administracao', memberId: 'm1' },
    );
    await t.save.execute(
      irmao,
      { mostrar: {}, memoria: { texto: 'outro' }, publicar: false },
      { modo: 'irmao' },
    );
    expect(t.bios.byId.get('m1')!.memoria.texto).toBe('Texto da Loja');
  });

  it('família envia pelo link e a Administração aprova', async () => {
    const t = await setup(buildMember({ situacao: 'falecido', userId: null }));
    const link = await t.createLink.execute(admin, 'm1');
    expect(link.ok).toBe(true);
    if (!link.ok) return;
    const form = await t.getForm.execute(link.value.token);
    expect(form.ok && form.value.memberNome).toBe('José Ribamar Ferreira');
    const sent = await t.submit.execute(link.value.token, {
      autorNome: 'Maria Helena Ferreira',
      parentesco: 'Filha',
      texto: 'Nasceu em Jataí.',
      nomesFamiliares: 'Maria Helena e Carlos',
      mostrarNomes: true,
    });
    expect(sent.ok).toBe(true);
    expect(t.bios.byId.has('m1')).toBe(false);
    const reviewed = await t.review.execute(admin, link.value.submission.id, 'aprovar');
    expect(reviewed.ok).toBe(true);
    const bio = t.bios.byId.get('m1')!;
    expect(bio.situacaoPublicacao).toBe('publicado');
    expect(bio.memoria.autorNome).toBe('Maria Helena Ferreira');
    expect(bio.mostrar.palavras).toBe(true);
    expect(bio.mostrar.familia).toBe(true);
    // Link aprovado não aceita novo envio.
    const again = await t.submit.execute(link.value.token, {
      autorNome: 'X',
      parentesco: 'Y',
      texto: 'Z',
      mostrarNomes: false,
    });
    expect(again.ok).toBe(false);
  });

  it('código errado não abre o formulário', async () => {
    const t = await setup();
    const form = await t.getForm.execute('codigo-que-nao-existe');
    expect(form.ok).toBe(false);
  });

  it('cria cadastro mínimo só para Venerável sem cadastro e sem nome parecido', async () => {
    const t = await setup(buildMember({ nomeCompleto: 'Olinto Pereira de Castro' }));
    await t.members.create(
      buildMember({ id: 'm2', userId: null, nomeCompleto: 'Parisi Mário Vittorio' }),
    );
    const list = new ListHistoricalVenerableMembersUseCase(t.historyDeps);
    const rows = await list.execute(admin);
    expect(rows.ok).toBe(true);
    if (!rows.ok) return;
    expect(rows.value.find((r) => r.nomeCompleto === 'Olinto Pereira de Castro')?.situacao).toBe(
      'tem_cadastro',
    );
    const parisi = rows.value.find((r) => r.nomeCompleto.startsWith('Parisi'));
    if (parisi && parisi.nomeCompleto !== 'Parisi Mário Vittorio')
      expect(parisi.situacao).toBe('parecido');
    const create = new CreateHistoricalVenerableMembersUseCase(t.historyDeps);
    const result = await create.execute(admin);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const semCadastro = rows.value.filter((r) => r.situacao === 'sem_cadastro').length;
    expect(result.value.criados.length).toBe(semCadastro);
    const segunda = await create.execute(admin);
    expect(segunda.ok && segunda.value.criados.length).toBe(0);
  });
});

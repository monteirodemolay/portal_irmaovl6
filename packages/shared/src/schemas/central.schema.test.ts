import { describe, expect, it } from 'vitest';
import {
  centralAffiliationEntrySchema,
  centralCertificateEntrySchema,
  centralEducationEntrySchema,
  centralEmploymentEntrySchema,
  memberCentralProfileSchema,
} from './central.schema';

function baseInput() {
  return {
    apresentacao: null,
    interesses: null,
    cidadeExibicao: null,
    areaAtuacao: null,
    areaAtuacaoOutra: null,
    especializacao: null,
    especializacaoOutra: null,
    formacao: null,
    resumoProfissional: null,
    negocios: [],
    historicoProfissional: [],
    formacaoAcademica: [],
    competencias: [],
    servicos: [],
    afiliacoes: [],
    lojasVisitadas: null,
    interessesMaconicos: null,
    externalLinks: {
      whatsapp: null,
      instagram: null,
      facebook: null,
      linkedin: null,
      lattes: null,
      site: null,
    },
  };
}

describe('memberCentralProfileSchema', () => {
  it('aceita uma chave válida da taxonomia de área de atuação', () => {
    const result = memberCentralProfileSchema.safeParse({ ...baseInput(), areaAtuacao: 'direito' });
    expect(result.success).toBe(true);
  });

  it('rejeita uma chave fora da taxonomia', () => {
    const result = memberCentralProfileSchema.safeParse({
      ...baseInput(),
      areaAtuacao: 'astronomia',
    });
    expect(result.success).toBe(false);
  });

  it('exige areaAtuacaoOutra preenchido quando areaAtuacao é "outra"', () => {
    const semTexto = memberCentralProfileSchema.safeParse({
      ...baseInput(),
      areaAtuacao: 'outra',
      areaAtuacaoOutra: null,
    });
    expect(semTexto.success).toBe(false);

    const comTexto = memberCentralProfileSchema.safeParse({
      ...baseInput(),
      areaAtuacao: 'outra',
      areaAtuacaoOutra: 'Astronomia amadora',
    });
    expect(comTexto.success).toBe(true);
  });

  it('limita competências a 30 itens e serviços a 10', () => {
    const excesso = Array.from({ length: 31 }, (_, i) => `tag-${i}`);
    const result = memberCentralProfileSchema.safeParse({
      ...baseInput(),
      competencias: excesso,
    });
    expect(result.success).toBe(false);

    const ok = memberCentralProfileSchema.safeParse({
      ...baseInput(),
      competencias: excesso.slice(0, 30),
      servicos: excesso.slice(0, 10),
    });
    expect(ok.success).toBe(true);
  });

  it('aceita uma apresentação bem mais longa que o antigo limite de 500 caracteres (até 4000)', () => {
    const textoLongo = 'a'.repeat(3200);
    const result = memberCentralProfileSchema.safeParse({
      ...baseInput(),
      apresentacao: textoLongo,
    });
    expect(result.success).toBe(true);

    const textoExcedente = 'a'.repeat(4001);
    const excedido = memberCentralProfileSchema.safeParse({
      ...baseInput(),
      apresentacao: textoExcedente,
    });
    expect(excedido.success).toBe(false);
  });

  it('limita afiliações a 20 entradas', () => {
    const entry = {
      id: 'a1',
      nomeInstituicao: 'Instituição',
      papel: null,
      abrangencia: null,
      pais: null,
      descricao: null,
      siteUrl: null,
      instagram: null,
      logoUrl: null,
    };
    const excesso = Array.from({ length: 21 }, (_, i) => ({ ...entry, id: `a${i}` }));
    const result = memberCentralProfileSchema.safeParse({ ...baseInput(), afiliacoes: excesso });
    expect(result.success).toBe(false);

    const ok = memberCentralProfileSchema.safeParse({
      ...baseInput(),
      afiliacoes: excesso.slice(0, 20),
    });
    expect(ok.success).toBe(true);
  });

  it('limita histórico profissional a 50 entradas', () => {
    const entry = {
      id: 'h1',
      empresa: 'Empresa X',
      cargo: null,
      dataInicio: null,
      dataFim: null,
      atual: false,
      descricao: null,
    };
    const excesso = Array.from({ length: 51 }, (_, i) => ({ ...entry, id: `h${i}` }));
    const result = memberCentralProfileSchema.safeParse({
      ...baseInput(),
      historicoProfissional: excesso,
    });
    expect(result.success).toBe(false);

    const ok = memberCentralProfileSchema.safeParse({
      ...baseInput(),
      historicoProfissional: excesso.slice(0, 50),
    });
    expect(ok.success).toBe(true);
  });

  it('limita formação acadêmica a 50 entradas', () => {
    const entry = {
      id: 'f1',
      nivel: 'graduacao',
      instituicao: 'Universidade X',
      curso: null,
      dataInicio: null,
      dataFim: null,
      atual: false,
      descricao: null,
    };
    const excesso = Array.from({ length: 51 }, (_, i) => ({ ...entry, id: `f${i}` }));
    const result = memberCentralProfileSchema.safeParse({
      ...baseInput(),
      formacaoAcademica: excesso,
    });
    expect(result.success).toBe(false);

    const ok = memberCentralProfileSchema.safeParse({
      ...baseInput(),
      formacaoAcademica: excesso.slice(0, 50),
    });
    expect(ok.success).toBe(true);
  });
});

describe('formações e certificados no modelo do LinkedIn', () => {
  it('formação pede só a instituição', () => {
    const entry = {
      id: 'f1',
      nivel: null,
      instituicao: 'Universidade X',
      curso: null,
      dataInicio: null,
      dataFim: null,
      atual: false,
      descricao: null,
    };
    expect(centralEducationEntrySchema.safeParse(entry).success).toBe(true);
    expect(centralEducationEntrySchema.safeParse({ ...entry, instituicao: ' ' }).success).toBe(
      false,
    );
  });

  it('certificado só aceita link http ou https', () => {
    const certificado = {
      id: 'c1',
      nome: 'Pregoeiro',
      organizacao: 'Escola X',
      dataEmissao: '2024-03',
      dataValidade: null,
      credencialId: null,
      credencialUrl: 'https://exemplo.com/c1',
    };
    const valida = (credencialUrl: string) =>
      centralCertificateEntrySchema.safeParse({ ...certificado, credencialUrl }).success;
    expect(valida('https://exemplo.com/c1')).toBe(true);
    expect(valida('javascript:alert(1)')).toBe(false);
  });
});

describe('centralEmploymentEntrySchema', () => {
  const base = {
    id: 'h1',
    empresa: 'Prefeitura de Rio Verde',
    cargo: 'Servidor(a) Público(a)',
    dataInicio: new Date('2023-06-01'),
    dataFim: null,
    atual: true,
    descricao: null,
  };

  it('exige empresa preenchida', () => {
    const result = centralEmploymentEntrySchema.safeParse({ ...base, empresa: '' });
    expect(result.success).toBe(false);
  });

  it('aceita datas em string ISO (vindas do JSON do formulário) via coerção', () => {
    const result = centralEmploymentEntrySchema.safeParse({
      ...base,
      dataInicio: '2023-06-01T00:00:00.000Z',
    });
    expect(result.success).toBe(true);
  });

  it('rejeita um período marcado como atual com data de término preenchida', () => {
    const result = centralEmploymentEntrySchema.safeParse({
      ...base,
      atual: true,
      dataFim: new Date('2024-01-01'),
    });
    expect(result.success).toBe(false);
  });

  it('aceita um período encerrado (atual: false) com data de término', () => {
    const result = centralEmploymentEntrySchema.safeParse({
      ...base,
      atual: false,
      dataFim: new Date('2024-01-01'),
    });
    expect(result.success).toBe(true);
  });
});

describe('centralAffiliationEntrySchema', () => {
  const base = {
    id: 'a1',
    nomeInstituicao: 'Rotary Club',
    papel: null,
    abrangencia: null,
    pais: null,
    descricao: null,
    siteUrl: null,
    instagram: null,
    logoUrl: null,
  };

  it('exige nomeInstituicao preenchido', () => {
    const result = centralAffiliationEntrySchema.safeParse({ ...base, nomeInstituicao: '' });
    expect(result.success).toBe(false);
  });

  it('rejeita siteUrl que não é uma URL válida', () => {
    const result = centralAffiliationEntrySchema.safeParse({ ...base, siteUrl: 'não é url' });
    expect(result.success).toBe(false);
  });

  it('aceita siteUrl nulo', () => {
    const result = centralAffiliationEntrySchema.safeParse({ ...base, siteUrl: null });
    expect(result.success).toBe(true);
  });

  it('só aceita as 3 chaves de abrangência', () => {
    const valido = centralAffiliationEntrySchema.safeParse({
      ...base,
      abrangencia: 'internacional',
    });
    expect(valido.success).toBe(true);

    const invalido = centralAffiliationEntrySchema.safeParse({
      ...base,
      abrangencia: 'global',
    });
    expect(invalido.success).toBe(false);
  });
});

describe('centralEducationEntrySchema', () => {
  const base = {
    id: 'f1',
    nivel: 'graduacao' as const,
    instituicao: 'Universidade Federal de Goiás',
    curso: 'Direito',
    dataInicio: new Date('2018-02-01'),
    dataFim: new Date('2022-12-01'),
    atual: false,
    descricao: null,
  };

  it('exige instituição preenchida', () => {
    const result = centralEducationEntrySchema.safeParse({ ...base, instituicao: '' });
    expect(result.success).toBe(false);
  });

  it('só aceita uma chave válida da taxonomia de nível de ensino', () => {
    const valido = centralEducationEntrySchema.safeParse({ ...base, nivel: 'pos_doutorado' });
    expect(valido.success).toBe(true);

    const invalido = centralEducationEntrySchema.safeParse({ ...base, nivel: 'mba' });
    expect(invalido.success).toBe(false);
  });

  it('rejeita um período marcado como atual com data de término preenchida', () => {
    const result = centralEducationEntrySchema.safeParse({
      ...base,
      atual: true,
      dataFim: new Date('2024-01-01'),
    });
    expect(result.success).toBe(false);
  });

  it('aceita nível sem curso/período informado (nada é obrigatório além de nível e instituição)', () => {
    const result = centralEducationEntrySchema.safeParse({
      id: 'f2',
      nivel: 'ensino_fundamental',
      instituicao: 'Escola Municipal X',
      curso: null,
      dataInicio: null,
      dataFim: null,
      atual: false,
      descricao: null,
    });
    expect(result.success).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import type { Member, MemberCentralProfile } from '@vl6/domain';
import {
  ABA_DA_PARTE,
  PARTES_DO_PERFIL,
  dadosDoCadastro,
  lerParte,
  parteDaAncora,
} from './partes-do-perfil';

const irmao = {
  whatsapp: '64 90000-0000',
  telefone: '',
  email: null,
  cim: '123',
  situacao: 'ativo',
  grau: 'companheiro',
  dataIniciacao: new Date('2020-05-10T00:00:00Z'),
  filhos: [{ id: '1', nome: 'Bia Exemplo', aniversarioDia: 3, aniversarioMes: 2, sexo: 'F' }],
} as unknown as Member;

describe('partes do perfil', () => {
  it('toda parte tem uma aba', () => {
    for (const parte of PARTES_DO_PERFIL) expect(ABA_DA_PARTE[parte]).toBeTruthy();
  });
  it('só aceita parte conhecida no endereço', () => {
    expect(lerParte('contatos')).toBe('contatos');
    expect(lerParte('qualquer')).toBeNull();
    expect(lerParte(['contatos'])).toBeNull();
  });
  it('entende as âncoras antigas do Editar perfil', () => {
    expect(parteDaAncora('#legado-da-familia')).toBe('familia');
    expect(parteDaAncora('#nada')).toBeNull();
  });
  it('separa o cadastro por parte e marca o que falta como não informado', () => {
    const d = dadosDoCadastro(irmao);
    expect(d.contatos?.filter((l) => !l.opcional)).toEqual([
      { rotulo: 'WhatsApp', valor: '64 90000-0000' },
      { rotulo: 'Telefone', valor: null },
      { rotulo: 'E-mail', valor: null },
    ]);
    expect(d.maconaria?.find((l) => l.rotulo === 'Iniciação')?.valor).toBe('10/05/2020');
    expect(d.maconaria?.some((l) => l.rotulo === 'Exaltação')).toBe(false);
    expect(d.familia?.find((l) => l.rotulo === 'Filha')?.valor).toBe('Bia Exemplo · 3 de fev');
    expect(d.familia?.some((l) => l.rotulo === 'Cunhada')).toBe(false);
  });
  it('mostra a Loja de iniciação de quem veio de outra Loja', () => {
    expect(dadosDoCadastro(irmao).maconaria).toContainEqual({
      rotulo: 'Loja em que iniciou',
      valor: 'Nossa Loja',
    });
    const m = dadosDoCadastro({
      ...irmao,
      lojaIniciacao: 'Loja Exemplo',
      grauIngresso: 'aprendiz',
    });
    expect(m.maconaria?.find((l) => l.rotulo === 'Loja em que iniciou')?.valor).toBe(
      'Loja Exemplo',
    );
    expect(m.maconaria?.find((l) => l.rotulo === 'Ingresso na nossa Loja')?.valor).toBeNull();
  });
  it('observações internas só para quem edita o cadastro', () => {
    const m = { ...irmao, observacoes: 'nota' };
    expect(dadosDoCadastro(m).administracao?.some((l) => l.valor === 'nota')).toBe(false);
    expect(
      dadosDoCadastro(m, null, { verObservacoes: true }).administracao?.some(
        (l) => l.valor === 'nota',
      ),
    ).toBe(true);
  });
  it('texto antigo diferente do atual não some', () => {
    const central = { apresentacao: 'Nova', externalLinks: {} } as unknown as MemberCentralProfile;
    const d = dadosDoCadastro({ ...irmao, biografia: 'Antiga' }, central);
    expect(d.apresentacao?.find((l) => l.valor === 'Antiga')).toBeTruthy();
  });
});

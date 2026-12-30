import { describe, expect, it } from 'vitest';
import type { CentralEmploymentEntry } from '@vl6/domain';
import {
  CURRICULO_PASSADO_AO_PERFIL,
  lerDataAntiga,
  paginaDaEmpresa,
  temDadosSoNoCurriculo,
  unirCurriculo,
} from './curriculo-unico';

const utc = (ano: number, mes = 1) => new Date(Date.UTC(ano, mes - 1, 1));
const emprego = (p: Partial<CentralEmploymentEntry>): CentralEmploymentEntry => ({
  id: 'e1',
  empresa: 'Prefeitura Exemplo',
  cargo: null,
  dataInicio: null,
  dataFim: null,
  atual: true,
  descricao: null,
  ...p,
});
const vazio = { ...CURRICULO_PASSADO_AO_PERFIL };

describe('unirCurriculo', () => {
  it('traz para o perfil vazio tudo o que estava no currículo', () => {
    const u = unirCurriculo(null, {
      resumo: 'Administrador.',
      formacao: [
        { id: 'f1', nivel: 'MBA', curso: 'Gestão', instituicao: '', ano: '2015' },
        { id: 'f2', nivel: 'Graduação', curso: 'Direito', instituicao: 'UniRV', ano: null },
      ],
      complementar: [
        { id: 'c1', curso: 'Pregão', instituicao: 'Enap', cargaHoraria: '40 h', ano: '2020' },
      ],
      atuacao: [
        {
          id: 'a1',
          organizacao: 'Loja A',
          cargo: 'Gerente',
          inicio: '2018-03',
          fim: '2021-12',
          descricao: 'Vendas',
          pageId: 'p1',
        },
      ],
      aptidoes: ['Licitações'],
    });
    expect(u.resumoProfissional).toBe('Administrador.');
    expect(u.formacaoAcademica[0]).toMatchObject({
      nivel: 'pos_graduacao',
      instituicao: 'Instituição não informada',
      dataFim: utc(2015),
      fimSemMes: true,
      descricao: 'Nível: MBA',
    });
    expect(u.formacaoAcademica[1]).toMatchObject({ nivel: 'graduacao', instituicao: 'UniRV' });
    expect(u.certificados[0]).toMatchObject({ nome: 'Pregão', cargaHoraria: '40 h' });
    expect(u.historicoProfissional[0]).toMatchObject({
      empresa: 'Loja A',
      dataInicio: utc(2018, 3),
      dataFim: utc(2021, 12),
      atual: false,
      pageId: 'p1',
    });
    expect(u.competencias).toEqual(['Licitações']);
  });

  it('não repete o que é igual e completa o que faltava', () => {
    const u = unirCurriculo(
      {
        competencias: ['licitações'],
        historicoProfissional: [emprego({ dataInicio: utc(2018, 3) })],
      },
      {
        ...vazio,
        aptidoes: ['Licitações', 'Excel'],
        atuacao: [
          {
            id: 'a1',
            organizacao: 'PREFEITURA  exemplo',
            cargo: 'Pregoeiro',
            inicio: '2018',
            fim: null,
            descricao: null,
            pageId: null,
          },
        ],
      },
    );
    expect(u.competencias).toEqual(['licitações', 'Excel']);
    expect(u.historicoProfissional).toHaveLength(1);
    expect(u.historicoProfissional[0]).toMatchObject({ id: 'e1', cargo: 'Pregoeiro' });
  });

  it('mantém separadas duas passagens pela mesma empresa', () => {
    const u = unirCurriculo(
      { historicoProfissional: [emprego({ dataInicio: utc(2020) })] },
      {
        ...vazio,
        atuacao: [
          {
            id: 'a1',
            organizacao: 'Prefeitura Exemplo',
            cargo: '',
            inicio: '2010-01',
            fim: '2012-01',
            descricao: null,
            pageId: null,
          },
        ],
      },
    );
    expect(u.historicoProfissional).toHaveLength(2);
  });

  it('data que não dá para ler vai para a descrição, sem se perder', () => {
    const u = unirCurriculo(null, {
      ...vazio,
      atuacao: [
        {
          id: 'a1',
          organizacao: 'Loja B',
          cargo: '',
          inicio: 'mar/18',
          fim: '2019',
          descricao: 'Caixa',
          pageId: null,
        },
      ],
    });
    expect(u.historicoProfissional[0]).toMatchObject({
      dataInicio: null,
      atual: false,
      descricao: 'Caixa\nInício: mar/18',
    });
  });

  it('unir de novo não muda o resultado', () => {
    const antigo = {
      ...vazio,
      resumo: 'Texto B',
      complementar: [
        { id: 'c1', curso: 'Pregão', instituicao: null, cargaHoraria: null, ano: '2020' },
      ],
      formacao: [{ id: 'f1', nivel: 'MBA', curso: 'Gestão', instituicao: 'X', ano: '2015' }],
    };
    const uma = unirCurriculo({ resumoProfissional: 'Texto A' }, antigo);
    expect(uma.resumoProfissional).toBe('Texto A\nTexto B');
    expect(unirCurriculo(uma, antigo)).toEqual(uma);
  });

  it('sabe quando não sobrou nada no currículo', () => {
    expect(temDadosSoNoCurriculo(vazio)).toBe(false);
    expect(temDadosSoNoCurriculo({ ...vazio, aptidoes: ['Excel'] })).toBe(true);
  });
});

describe('lerDataAntiga', () => {
  it('lê ano, ano e mês, e mês e ano', () => {
    expect(lerDataAntiga('2018')).toEqual({ data: utc(2018), semMes: true });
    expect(lerDataAntiga('2018-03')).toEqual({ data: utc(2018, 3), semMes: false });
    expect(lerDataAntiga('03/2018')).toEqual({ data: utc(2018, 3), semMes: false });
    expect(lerDataAntiga('2018-13')).toBeNull();
    expect(lerDataAntiga('atual')).toBeNull();
  });
});

describe('paginaDaEmpresa', () => {
  const pagina = (id: string, nome: string) => ({ id, nome, deletedAt: null, ativo: true });
  it('usa a página ligada, depois a de mesmo nome, e não escolhe entre homônimas', () => {
    const paginas = [pagina('p1', 'Café Exemplo'), pagina('p2', 'Outra'), pagina('p3', 'outra')];
    expect(paginaDaEmpresa(paginas, 'qualquer', 'p1')?.id).toBe('p1');
    expect(paginaDaEmpresa(paginas, 'cafe exemplo')?.id).toBe('p1');
    expect(paginaDaEmpresa(paginas, 'Outra')).toBeNull();
  });
});

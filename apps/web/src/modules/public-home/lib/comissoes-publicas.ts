import { normalizeForSearch } from '@vl6/shared';
import type { PublicCommittee, PublicCommitteeMember } from './public-home';

/** Quadro da página da Gestão: uma comissão, ou as funções de um Irmão só reunidas. */
export interface QuadroDeComissao {
  id: string;
  nome: string;
  descricao: string | null;
  membros: Array<PublicCommitteeMember & { funcao: string | null }>;
}

const MEMORIA_E_CULTURA = ['bibliotecario', 'historiador', 'museologo'];

/**
 * Bibliotecário, Historiador e Museólogo são funções de um Irmão só:
 * ficam juntas em "Memória e Cultura", com a função acima do nome
 * (desenho aprovado por Luís em 31/12/2026). As demais comissões têm
 * quadro próprio, na ordem recebida.
 */
export function quadrosDeComissao(comissoes: PublicCommittee[]): QuadroDeComissao[] {
  const ehFuncao = (comissao: PublicCommittee) =>
    MEMORIA_E_CULTURA.includes(normalizeForSearch(comissao.nome));
  const funcoes = comissoes.filter(ehFuncao);
  const quadros: QuadroDeComissao[] = comissoes
    .filter((comissao) => !ehFuncao(comissao))
    .map((comissao) => ({
      ...comissao,
      membros: comissao.membros.map((membro) => ({ ...membro, funcao: null })),
    }));
  if (funcoes.length > 0) {
    quadros.push({
      id: 'memoria-e-cultura',
      nome: 'Memória e Cultura',
      descricao:
        funcoes
          .map((funcao) => funcao.descricao)
          .filter(Boolean)
          .join(' ') || null,
      membros: funcoes.flatMap((funcao) =>
        funcao.membros.map((membro) => ({ ...membro, funcao: funcao.nome })),
      ),
    });
  }
  return quadros;
}

const PARTICULAS = new Set(['da', 'das', 'de', 'do', 'dos', 'e']);
const SUFIXOS = new Set(['junior', 'neto', 'filho', 'sobrinho']);

/** Iniciais do primeiro nome e do último sobrenome, para o quadro sem foto. */
export function iniciaisDoNome(nome: string): string {
  const partes = nome
    .trim()
    .split(/\s+/)
    .filter((parte) => parte && !PARTICULAS.has(parte.toLowerCase()));
  const semSufixo = partes.filter((parte) => !SUFIXOS.has(normalizeForSearch(parte)));
  const base = semSufixo.length > 1 ? semSufixo : partes;
  if (base.length === 0) return 'VL';
  const ultima = base.length > 1 ? base[base.length - 1]![0]! : '';
  return `${base[0]![0]!}${ultima}`.toUpperCase();
}

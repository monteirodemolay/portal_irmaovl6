import { normalizeForSearch } from '@vl6/shared';

/** O que a conferência de fotos em lote precisa saber de cada Irmão. */
export interface IrmaoParaFoto {
  id: string;
  nome: string;
  fotoUrl: string | null;
}

const PARTICULAS = new Set(['da', 'das', 'de', 'do', 'dos', 'e']);

const partesDoNome = (nome: string) =>
  nome
    .split(/[\s.,-]+/)
    .map((parte) => normalizeForSearch(parte))
    .filter((parte) => parte && !PARTICULAS.has(parte));

/** Nome do Irmão a partir do nome do arquivo, sem pasta nem extensão. */
export function nomeDoArquivo(caminho: string): string {
  return (caminho.split('/').pop() ?? caminho)
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/_/g, ' ')
    .normalize('NFC')
    .trim();
}

/**
 * Irmão da foto pelo nome completo. Só casa sozinho quando o nome é igual
 * (sem contar acento, maiúscula e partículas) e único no cadastro: pai e
 * filho com "Júnior" a mais, ou dois homônimos, ficam para a pessoa
 * escolher. `sugestoes` traz primeiro os nomes mais parecidos.
 */
export function casarFoto(
  arquivo: string,
  irmaos: IrmaoParaFoto[],
): { irmaoId: string | null; sugestoes: string[] } {
  const alvo = partesDoNome(nomeDoArquivo(arquivo));
  const chave = alvo.join(' ');
  const iguais = irmaos.filter((irmao) => partesDoNome(irmao.nome).join(' ') === chave);
  if (chave && iguais.length === 1) return { irmaoId: iguais[0]!.id, sugestoes: [] };

  const sugestoes = irmaos
    .map((irmao) => {
      const partes = partesDoNome(irmao.nome);
      return {
        id: irmao.id,
        mesmoPrimeiro: partes[0] === alvo[0],
        comuns: partes.filter((parte) => alvo.includes(parte)).length,
      };
    })
    .filter((item) => item.mesmoPrimeiro && item.comuns >= 2)
    .sort((a, b) => b.comuns - a.comuns)
    .slice(0, 5)
    .map((item) => item.id);
  return { irmaoId: null, sugestoes };
}

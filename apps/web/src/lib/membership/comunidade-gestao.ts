import type { Member } from '@vl6/domain';

/** Filtros que só a Gestão tem na Comunidade (lista única, 31/12/2026). */
export interface FiltrosDaGestao {
  situacao?: string;
  grau?: string;
  cargo?: string;
  cidade?: string;
}

function semAcento(valor: string | null | undefined): string {
  return (valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Busca da Gestão: além do que todo Irmão acha (`textoPublico`), acha por
 * CIM, cidade, cunhada e filhos, como fazia a antiga lista do cadastro.
 */
export function combinaComAGestao(
  irmao: Pick<Member, 'cim' | 'endereco' | 'conjugeNome' | 'filhos' | 'situacao' | 'grau'>,
  cargoAtual: string | null,
  textoPublico: string,
  termo: string | undefined,
  filtros: FiltrosDaGestao,
): boolean {
  if (filtros.situacao && irmao.situacao !== filtros.situacao) return false;
  if (filtros.grau && irmao.grau !== filtros.grau) return false;
  if (filtros.cargo && semAcento(cargoAtual) !== semAcento(filtros.cargo)) return false;
  if (filtros.cidade && !semAcento(irmao.endereco?.cidade).includes(semAcento(filtros.cidade)))
    return false;
  if (!termo) return true;
  return semAcento(
    [
      textoPublico,
      irmao.cim,
      irmao.endereco?.cidade,
      irmao.conjugeNome,
      ...irmao.filhos.map((f) => f.nome),
    ]
      .filter(Boolean)
      .join(' '),
  ).includes(semAcento(termo));
}

/**
 * Endereço antigo da lista (`/admin/pessoas/irmaos`) com os filtros de lá,
 * já no formato da Comunidade.
 */
export function comunidadeComFiltrosAntigos(
  comunidade: string,
  antigos: Record<string, string | string[] | undefined>,
  nomeDoCargo: (chave: string) => string,
): string {
  const params = new URLSearchParams();
  const ler = (chave: string) => {
    const valor = antigos[chave];
    return typeof valor === 'string' && valor.trim() ? valor.trim() : null;
  };
  const q = ler('nome') ?? ler('cim');
  if (q) params.set('q', q);
  for (const chave of ['situacao', 'grau', 'cidade'] as const) {
    const valor = ler(chave);
    if (valor) params.set(chave, valor);
  }
  const cargo = ler('cargo');
  if (cargo) params.set('cargo', nomeDoCargo(cargo));
  const qs = params.toString();
  return qs ? `${comunidade}?${qs}` : comunidade;
}

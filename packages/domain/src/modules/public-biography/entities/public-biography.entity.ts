import type { BaseEntity } from '../../../shared/base-entity';

/**
 * Blocos que o Irmão liga para aparecer no site público (pop-up dos
 * Ex-Veneráveis, aprovado por Luís em 20/12/2026). Sem o bloco ligado,
 * o pop-up mostra só o que já era público: nome, foto oficial, Gestões e
 * Vigilantes.
 */
export interface PublicBiographyVisibility {
  /** Data completa de nascimento, de falecimento e cidade natal. */
  datas: boolean;
  /** O que fez pela Loja: marco, realizações e lema. */
  loja: boolean;
  /** Trajetória maçônica em marcos: ano de iniciação, títulos e honrarias. */
  maconica: boolean;
  /** Vida profana: profissão, formação, comunidade e obras. */
  vida: boolean;
  /** Em suas palavras (Irmão vivo) ou Memória da família (quem partiu). */
  palavras: boolean;
  /** Nomes da esposa e dos filhos. */
  familia: boolean;
}

export interface PublicBiographyFamilyMemory {
  texto: string | null;
  frase: string | null;
  autorNome: string | null;
  parentesco: string | null;
  /** Nomes de familiares que a família aceitou mostrar. */
  nomesFamiliares: string | null;
}

/**
 * Biografia pública de um Mestre Instalado / Ex-Venerável. Um documento por
 * Irmão (`id === memberId`). Os dados que já existem no cadastro (foto,
 * datas, profissão, formação, títulos, honrarias) não são copiados para cá:
 * o site lê do cadastro e só usa esta ficha para o que é próprio da
 * biografia e para as chaves de visibilidade.
 */
export interface PublicBiography extends BaseEntity {
  memberId: string;
  /** Endereço próprio: /ex-veneraveis/<slug>. */
  slug: string;
  mostrar: PublicBiographyVisibility;
  cidadeNatal: string | null;
  lemaGestao: string | null;
  marcoGestao: string | null;
  realizacoes: string | null;
  servicosComunidade: string | null;
  obras: string | null;
  /** Em suas palavras: três perguntas fixas, até 600 letras cada. */
  quemSou: string | null;
  gestaoDeixou: string | null;
  palavraFutura: string | null;
  /** Memória escrita pela família ou pela Loja, para quem partiu. */
  memoria: PublicBiographyFamilyMemory;
  /** Fontes de cada informação, em texto livre (ata, jornal, depoimento...). */
  fontes: string | null;
  /** `publicado` aparece no site; `rascunho` fica só no Portal. */
  situacaoPublicacao: 'rascunho' | 'publicado';
  publicadoEm: Date | null;
  /** Quem escreveu por último: o próprio Irmão ou a Administração. */
  ultimaEdicaoPor: 'irmao' | 'administracao' | 'familia';
}

import { err, ok, ValidationError, type Result } from '../../../shared/result';
import type {
  PublicBiography,
  PublicBiographyFamilyMemory,
  PublicBiographyVisibility,
} from '../entities/public-biography.entity';

/** Limite das três perguntas de "Em suas palavras" (Luís, 20/12/2026). */
export const PUBLIC_BIOGRAPHY_QUESTION_MAX = 600;
export const PUBLIC_BIOGRAPHY_SHORT_MAX = 200;
export const PUBLIC_BIOGRAPHY_TEXT_MAX = 2000;
export const PUBLIC_BIOGRAPHY_MEMORY_MAX = 5000;

export const PUBLIC_BIOGRAPHY_VISIBILITY_KEYS = [
  'datas',
  'loja',
  'maconica',
  'filosofico',
  'vida',
  'formacao',
  'trabalho',
  'lattes',
  'publicacoes',
  'instituicoes',
  'palavras',
  'familia',
] as const satisfies readonly (keyof PublicBiographyVisibility)[];

/** Nada à mostra. */
export const EMPTY_PUBLIC_BIOGRAPHY_VISIBILITY: PublicBiographyVisibility = {
  datas: false,
  loja: false,
  maconica: false,
  filosofico: false,
  vida: false,
  formacao: false,
  trabalho: false,
  lattes: false,
  publicacoes: false,
  instituicoes: false,
  palavras: false,
  familia: false,
};

/** Toda biografia nasce com tudo à mostra; o Irmão retira o que quiser (Luís, 31/12/2026). */
export const FULL_PUBLIC_BIOGRAPHY_VISIBILITY: PublicBiographyVisibility = {
  datas: true,
  loja: true,
  maconica: true,
  filosofico: true,
  vida: true,
  formacao: true,
  trabalho: true,
  lattes: true,
  publicacoes: true,
  instituicoes: true,
  palavras: true,
  familia: true,
};

export const EMPTY_FAMILY_MEMORY: PublicBiographyFamilyMemory = {
  texto: null,
  frase: null,
  autorNome: null,
  parentesco: null,
  nomesFamiliares: null,
};

/** Endereço próprio pelo nome: "José Ribamar Ferreira" vira "jose-ribamar-ferreira". */
export function publicBiographySlug(nome: string): string {
  return (
    nome
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 90) || 'irmao'
  );
}

/** Mesmo critério de comparação de nomes da galeria pública. */
export function normalizeBiographyName(nome: string): string {
  return nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export interface PublicBiographyInput {
  mostrar: Partial<PublicBiographyVisibility>;
  abertura?: string | null;
  cidadeNatal?: string | null;
  lemaGestao?: string | null;
  marcoGestao?: string | null;
  realizacoes?: string | null;
  servicosComunidade?: string | null;
  obras?: string | null;
  quemSou?: string | null;
  gestaoDeixou?: string | null;
  palavraFutura?: string | null;
  memoria?: Partial<PublicBiographyFamilyMemory> | null;
  fontes?: string | null;
  publicar: boolean;
}

export type CleanPublicBiography = Pick<
  PublicBiography,
  | 'mostrar'
  | 'abertura'
  | 'cidadeNatal'
  | 'lemaGestao'
  | 'marcoGestao'
  | 'realizacoes'
  | 'servicosComunidade'
  | 'obras'
  | 'quemSou'
  | 'gestaoDeixou'
  | 'palavraFutura'
  | 'memoria'
  | 'fontes'
>;

const LABELS: Record<string, string> = {
  abertura: 'Texto de abertura',
  cidadeNatal: 'Cidade natal',
  lemaGestao: 'Lema da Gestão',
  marcoGestao: 'Marco da Gestão',
  realizacoes: 'Realizações',
  servicosComunidade: 'Serviços à comunidade',
  obras: 'Obras',
  quemSou: 'Quem sou eu',
  gestaoDeixou: 'O que a minha Gestão deixou',
  palavraFutura: 'Uma palavra para quem vem depois',
  fontes: 'Fontes',
  texto: 'Memória',
  frase: 'Frase',
  autorNome: 'Nome de quem escreveu',
  parentesco: 'Parentesco',
  nomesFamiliares: 'Nomes dos familiares',
};

function cleanText(value: string | null | undefined): string | null {
  if (typeof value !== 'string') return null;
  const texto = value
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((linha) => linha.replace(/[ \t]+/g, ' ').trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return texto || null;
}

function limit(campo: string, value: string | null, max: number): Result<string | null> {
  if (value && value.length > max) {
    return err(new ValidationError(`${LABELS[campo] ?? campo} passa de ${max} letras.`));
  }
  return ok(value);
}

/** Limpa espaços e confere os limites de cada campo. */
export function cleanPublicBiographyInput(
  input: PublicBiographyInput,
): Result<CleanPublicBiography> {
  const campos: Array<[keyof CleanPublicBiography, number]> = [
    ['abertura', PUBLIC_BIOGRAPHY_MEMORY_MAX],
    ['cidadeNatal', PUBLIC_BIOGRAPHY_SHORT_MAX],
    ['lemaGestao', PUBLIC_BIOGRAPHY_SHORT_MAX],
    ['marcoGestao', PUBLIC_BIOGRAPHY_SHORT_MAX],
    ['realizacoes', PUBLIC_BIOGRAPHY_TEXT_MAX],
    ['servicosComunidade', PUBLIC_BIOGRAPHY_TEXT_MAX],
    ['obras', PUBLIC_BIOGRAPHY_TEXT_MAX],
    ['quemSou', PUBLIC_BIOGRAPHY_QUESTION_MAX],
    ['gestaoDeixou', PUBLIC_BIOGRAPHY_QUESTION_MAX],
    ['palavraFutura', PUBLIC_BIOGRAPHY_QUESTION_MAX],
    ['fontes', PUBLIC_BIOGRAPHY_TEXT_MAX],
  ];
  const valores: Record<string, string | null> = {};
  for (const [campo, max] of campos) {
    const checked = limit(campo, cleanText(input[campo as keyof PublicBiographyInput] as string), max);
    if (!checked.ok) return checked;
    valores[campo] = checked.value;
  }
  const memoria: PublicBiographyFamilyMemory = { ...EMPTY_FAMILY_MEMORY };
  const memoriaCampos: Array<[keyof PublicBiographyFamilyMemory, number]> = [
    ['texto', PUBLIC_BIOGRAPHY_MEMORY_MAX],
    ['frase', PUBLIC_BIOGRAPHY_SHORT_MAX],
    ['autorNome', PUBLIC_BIOGRAPHY_SHORT_MAX],
    ['parentesco', PUBLIC_BIOGRAPHY_SHORT_MAX],
    ['nomesFamiliares', PUBLIC_BIOGRAPHY_SHORT_MAX * 2],
  ];
  for (const [campo, max] of memoriaCampos) {
    const checked = limit(campo, cleanText(input.memoria?.[campo] ?? null), max);
    if (!checked.ok) return checked;
    memoria[campo] = checked.value;
  }
  const mostrar = { ...EMPTY_PUBLIC_BIOGRAPHY_VISIBILITY };
  for (const key of PUBLIC_BIOGRAPHY_VISIBILITY_KEYS) mostrar[key] = input.mostrar[key] === true;
  return ok({
    mostrar,
    abertura: valores.abertura ?? null,
    cidadeNatal: valores.cidadeNatal ?? null,
    lemaGestao: valores.lemaGestao ?? null,
    marcoGestao: valores.marcoGestao ?? null,
    realizacoes: valores.realizacoes ?? null,
    servicosComunidade: valores.servicosComunidade ?? null,
    obras: valores.obras ?? null,
    quemSou: valores.quemSou ?? null,
    gestaoDeixou: valores.gestaoDeixou ?? null,
    palavraFutura: valores.palavraFutura ?? null,
    memoria,
    fontes: valores.fontes ?? null,
  });
}

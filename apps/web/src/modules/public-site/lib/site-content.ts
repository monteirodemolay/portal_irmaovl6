/**
 * Conteúdo editável do site público (vl6.com.br servido pelo Portal).
 *
 * Decisão de Luís (16/12/2026): o site público é administrado pelo /admin
 * do Portal, mas **nada dele fica no Firestore**. Cada seção é um item da
 * coleção CMS `SitePublico` do Wix (campos `chave`, `titulo`, `conteudo`),
 * gravado pelo painel e lido com cache. Notícias e Palavra do Venerável vêm
 * do Blog do Wix. Este arquivo define o formato de cada seção, o conteúdo
 * de partida e a validação do que chega do Wix ou do formulário.
 *
 * Privacidade: só dados institucionais. Nenhum campo aceita contato,
 * documento ou dado pessoal de Irmão; de pessoas, só nome, cargo/gestão e
 * retrato oficial já públicos.
 */
import { z } from 'zod';
import {
  A_MACONARIA_BLOCOS,
  EX_VENERAVEIS_ITENS,
  HISTORIA_BLOCOS,
  LINHA_DO_TEMPO_ITENS,
} from './default-content.data';

export const SITE_COLLECTION_ID = 'SitePublico';

const texto = (max: number) => z.string().trim().max(max);
/** Só https, caminho interno do site (/inicio/...) ou vazio. */
const linkSeguro = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === '' || v.startsWith('https://') || /^\/[\w\-./%~#?=&çãõáéíóúâêôà]*$/i.test(v), {
    message: 'Use um endereço https:// ou um caminho do site começando com /.',
  });
const imagemUrl = linkSeguro;

export const blocoTextoSchema = z.object({
  tipo: z.enum(['titulo', 'paragrafo', 'citacao', 'item']),
  texto: texto(4000).min(1),
});
export type BlocoTexto = z.infer<typeof blocoTextoSchema>;

export const exVeneravelSchema = z.object({
  gestao: texto(40),
  nome: texto(120).min(1),
  fotoUrl: imagemUrl,
  /** Ex.: "Concluiu o mandato" quando houve substituição no meio da gestão. */
  observacao: texto(120).default(''),
});
export type ExVeneravel = z.infer<typeof exVeneravelSchema>;

export const marcoSchema = z.object({
  data: texto(40).min(1),
  titulo: texto(120),
  texto: texto(1000),
  link: linkSeguro,
});
export type MarcoLinhaDoTempo = z.infer<typeof marcoSchema>;

export const inicioSchema = z.object({
  aviso: z.object({
    ativo: z.boolean(),
    texto: texto(240),
    link: linkSeguro,
  }),
  heroEtiqueta: texto(80),
  heroTitulo: texto(160).min(1),
  heroTexto: texto(600),
  heroImagemUrl: imagemUrl,
  sessao: z.object({
    /** 0 = domingo … 1 = segunda … 6 = sábado. */
    diaSemana: z.number().int().min(0).max(6),
    hora: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    /** Último dia do recesso (AAAA-MM-DD); vazio quando não há recesso. */
    recessoAte: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/),
  }),
  numeros: z
    .array(z.object({ valor: texto(30).min(1), rotulo: texto(60) }))
    .max(4),
  palavraChamada: texto(300),
  instagram: z.object({
    usuario: texto(60).regex(/^[\w.]*$/),
    posts: z
      .array(z.object({ imagemUrl: imagemUrl.refine((v) => v !== ''), link: linkSeguro, legenda: texto(200) }))
      .max(24),
  }),
});
export type InicioConteudo = z.infer<typeof inicioSchema>;

export const gestaoSchema = z.object({
  nome: texto(80).min(1),
  lema: texto(160),
  texto: texto(1500),
  cargos: z
    .array(z.object({ cargo: texto(60).min(1), nome: texto(120).min(1), fotoUrl: imagemUrl }))
    .max(40),
});
export type GestaoConteudo = z.infer<typeof gestaoSchema>;

export const paginaTextoSchema = z.object({
  etiqueta: texto(120),
  titulo: texto(200).min(1),
  resumo: texto(600),
  blocos: z.array(blocoTextoSchema).max(400),
});
export type PaginaTextoConteudo = z.infer<typeof paginaTextoSchema>;

export const exVeneraveisSchema = z.object({
  itens: z.array(exVeneravelSchema).max(200),
  nota: texto(400),
});
export type ExVeneraveisConteudo = z.infer<typeof exVeneraveisSchema>;

export const linhaDoTempoSchema = z.object({
  itens: z.array(marcoSchema).max(200),
});
export type LinhaDoTempoConteudo = z.infer<typeof linhaDoTempoSchema>;

export const contatoSchema = z.object({
  nomeOficial: texto(120),
  cnpj: texto(30),
  endereco: texto(200),
  mapaUrl: linkSeguro,
  telefone: texto(40),
  /** Só dígitos com DDI, ex.: 5564992840747. Vazio esconde o botão. */
  whatsapp: z.string().trim().regex(/^(\d{10,15})?$/),
  email: z.union([z.literal(''), z.string().trim().email().max(120)]),
  reunioes: texto(120),
  aviso: texto(800),
  instagram: linkSeguro,
  facebook: linkSeguro,
  youtube: linkSeguro,
});
export type ContatoConteudo = z.infer<typeof contatoSchema>;

export const entidadesSchema = z.object({
  resumo: texto(600),
  itens: z
    .array(
      z.object({
        nome: texto(120).min(1),
        tipo: texto(80),
        descricao: texto(1200),
        logoUrl: imagemUrl,
        instagram: linkSeguro,
        link: linkSeguro,
      }),
    )
    .max(20),
});
export type EntidadesConteudo = z.infer<typeof entidadesSchema>;

export const SECAO_SCHEMAS = {
  inicio: inicioSchema,
  gestao: gestaoSchema,
  historia: paginaTextoSchema,
  'a-maconaria': paginaTextoSchema,
  'ex-veneraveis': exVeneraveisSchema,
  'linha-do-tempo': linhaDoTempoSchema,
  entidades: entidadesSchema,
  contato: contatoSchema,
} as const;

export type SecaoChave = keyof typeof SECAO_SCHEMAS;
export const SECAO_CHAVES = Object.keys(SECAO_SCHEMAS) as SecaoChave[];

export interface SiteConteudo {
  inicio: InicioConteudo;
  gestao: GestaoConteudo;
  historia: PaginaTextoConteudo;
  'a-maconaria': PaginaTextoConteudo;
  'ex-veneraveis': ExVeneraveisConteudo;
  'linha-do-tempo': LinhaDoTempoConteudo;
  entidades: EntidadesConteudo;
  contato: ContatoConteudo;
}

export const SECAO_TITULOS: Record<SecaoChave, string> = {
  inicio: 'Página inicial',
  gestao: 'Gestão',
  historia: 'História',
  'a-maconaria': 'A Maçonaria',
  'ex-veneraveis': 'Ex-Veneráveis',
  'linha-do-tempo': 'Linha do Tempo',
  entidades: 'Família Verdadeira Luz',
  contato: 'Contato',
};

const VM_DINO = EX_VENERAVEIS_ITENS.find((item) => item.nome === 'Dino Moraes de Sousa')?.fotoUrl ?? '';

export const SITE_PADRAO: SiteConteudo = {
  inicio: {
    aviso: {
      ativo: true,
      texto: 'Recesso maçônico até 24/01. As sessões voltam em 25 de janeiro.',
      link: '/inicio/noticias',
    },
    heroEtiqueta: 'Desde 31 de julho de 1947',
    heroTitulo: 'Construindo homens melhores para uma sociedade melhor.',
    heroTexto:
      'Loja Maçônica Verdadeira Luz nº 06, uma das mais tradicionais Oficinas da Maçonaria Goiana, em Rio Verde. Jurisdicionada à Grande Loja Maçônica do Estado de Goiás.',
    heroImagemUrl: '/inicio/fachada-templo.webp',
    sessao: { diaSemana: 1, hora: '20:00', recessoAte: '2027-01-24' },
    numeros: [
      { valor: '1947', rotulo: 'Ano de fundação' },
      { valor: '79 anos', rotulo: 'De história em Rio Verde' },
      { valor: 'Segundas', rotulo: 'Sessões às 20h' },
      { valor: 'Centro', rotulo: 'Rua Raul Seabra, 71' },
    ],
    palavraChamada: 'Reflexão, orientação e fraternidade para o fortalecimento da nossa Oficina.',
    instagram: {
      usuario: 'lojavl6',
      posts: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({
        imagemUrl: `/inicio/instagram/ig${n}.webp`,
        link: 'https://www.instagram.com/lojavl6',
        legenda: '',
      })),
    },
  },
  gestao: {
    nome: 'Gestão 2026/2027',
    lema: 'Fortalecendo Laços, Construindo o Futuro',
    texto:
      'A Gestão 2026/2027 reafirma o compromisso de valorizar a fraternidade dentro e fora do Templo, aproximando os Irmãos e suas famílias da vida da Loja.',
    cargos: [
      { cargo: 'Venerável Mestre', nome: 'Dino Moraes de Sousa', fotoUrl: VM_DINO },
      { cargo: '1º Vigilante', nome: 'Evando Carmo Peres', fotoUrl: '/inicio/gestao/evando-carmo-peres.webp' },
      { cargo: '2º Vigilante', nome: 'Gilson Borges Mendonça', fotoUrl: '/inicio/gestao/gilson-borges-mendonca.webp' },
    ],
  },
  historia: {
    etiqueta: 'Fundada em 31 de julho de 1947',
    titulo: 'Um legado de Luz, Fraternidade e Construção Moral',
    resumo:
      'Mais de sete décadas preservando os valores da Liberdade, Igualdade e Fraternidade em Rio Verde, Goiás.',
    blocos: HISTORIA_BLOCOS,
  },
  'a-maconaria': {
    etiqueta: 'Tradição, valores e construção humana',
    titulo: 'Uma instituição dedicada ao aperfeiçoamento do homem e da sociedade',
    resumo: '',
    blocos: A_MACONARIA_BLOCOS,
  },
  'ex-veneraveis': {
    itens: EX_VENERAVEIS_ITENS,
    nota: 'Primeiro Venerável Mestre: Olinto Pereira de Castro (1947).',
  },
  'linha-do-tempo': { itens: LINHA_DO_TEMPO_ITENS },
  entidades: {
    resumo:
      'As entidades que caminham ao lado da Verdadeira Luz nº 06 e reúnem as famílias e os jovens ligados à Loja.',
    itens: [
      {
        nome: 'Fraternidade Feminina Verdadeira Luz',
        tipo: 'Fraternidade Feminina',
        descricao:
          'Reúne as cunhadas, esposas dos Irmãos da Loja, em ações sociais, eventos e no convívio entre as famílias da Verdadeira Luz.',
        logoUrl: '/inicio/fraternidade-feminina.webp',
        instagram: '',
        link: '',
      },
      {
        nome: 'Capítulo DeMolay Rio Verde nº 350',
        tipo: 'Ordem DeMolay',
        descricao:
          'Organização para rapazes de 12 a 21 anos, apoiada pela Maçonaria, que forma jovens líderes com base no amor filial, na reverência, na cortesia, no companheirismo, na fidelidade, na pureza e no patriotismo.',
        logoUrl: '',
        instagram: 'https://www.instagram.com/caprioverde350',
        link: '',
      },
      {
        nome: 'Bethel nº 08 das Filhas de Jó',
        tipo: 'Filhas de Jó Internacional',
        descricao:
          'Organização para moças de 10 a 20 anos, ligadas por parentesco a maçons, que desenvolve caráter, liderança e serviço à comunidade.',
        logoUrl: '',
        instagram: 'https://www.instagram.com/bethel08go',
        link: '',
      },
    ],
  },
  contato: {
    nomeOficial: 'Loja Simbólica Verdadeira Luz 06',
    cnpj: '02.454.130/0001-20',
    endereco: 'Rua Raul Seabra, 71, Centro, Rio Verde, GO 75.901-300',
    mapaUrl: 'https://www.google.com/maps/search/?api=1&query=Rua+Raul+Seabra%2C+71%2C+Centro%2C+Rio+Verde+GO',
    telefone: '(64) 99284-0747',
    whatsapp: '5564992840747',
    email: 'arls006@gleg.org.br',
    reunioes: 'Segunda-feira, às 20:00',
    aviso:
      'Este espaço é destinado ao contato institucional com a Loja Maçônica Verdadeira Luz nº 06. Mensagens relacionadas à administração, eventos e informações serão respondidas oportunamente. Solicitações de admissão à Ordem não são tratadas por este canal.',
    instagram: 'https://www.instagram.com/lojavl6',
    facebook: 'https://www.facebook.com/lojavl6/',
    youtube: 'https://www.youtube.com/@lojavl6',
  },
};

/**
 * Valida o que veio do Wix. Seção inválida ou ausente usa o padrão, para a
 * página nunca quebrar por um item mal gravado.
 */
export function parseSecao<K extends SecaoChave>(chave: K, valor: unknown): SiteConteudo[K] {
  const parsed = SECAO_SCHEMAS[chave].safeParse(valor);
  return parsed.success ? (parsed.data as SiteConteudo[K]) : SITE_PADRAO[chave];
}

export function isSecaoChave(value: string): value is SecaoChave {
  return (SECAO_CHAVES as string[]).includes(value);
}

const DIA_MS = 24 * 60 * 60 * 1000;

/** Data de hoje (AAAA-MM-DD) e hora em Brasília, sem depender do fuso do servidor. */
function partesBrasilia(agora: Date): { data: string; minutos: number } {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const p = Object.fromEntries(fmt.formatToParts(agora).map((x) => [x.type, x.value]));
  return { data: `${p.year}-${p.month}-${p.day}`, minutos: Number(p.hour) * 60 + Number(p.minute) };
}

export interface ProximaSessao {
  /** AAAA-MM-DD em Brasília. */
  data: string;
  hora: string;
  dias: number;
  /** "Segunda, 25 de janeiro" */
  rotulo: string;
}

const DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

/**
 * Próxima sessão ordinária: o próximo dia da semana configurado, depois do
 * fim do recesso. Se hoje é o dia e a hora ainda não passou, é hoje.
 */
export function calcularProximaSessao(
  sessao: InicioConteudo['sessao'],
  agora: Date = new Date(),
): ProximaSessao {
  const { data: hoje, minutos } = partesBrasilia(agora);
  const [h, m] = sessao.hora.split(':').map(Number) as [number, number];
  const hojeUtc = Date.parse(`${hoje}T00:00:00Z`);
  let inicio = hojeUtc;
  if (sessao.recessoAte) {
    const fimRecesso = Date.parse(`${sessao.recessoAte}T00:00:00Z`) + DIA_MS;
    if (fimRecesso > inicio) inicio = fimRecesso;
  }
  let dia = inicio;
  for (let i = 0; i < 8; i += 1) {
    const candidato = inicio + i * DIA_MS;
    const passouHoje = candidato === hojeUtc && minutos >= h * 60 + m;
    if (new Date(candidato).getUTCDay() === sessao.diaSemana && !passouHoje) {
      dia = candidato;
      break;
    }
  }
  const d = new Date(dia);
  return {
    data: d.toISOString().slice(0, 10),
    hora: sessao.hora,
    dias: Math.round((dia - hojeUtc) / DIA_MS),
    rotulo: `${DIAS[d.getUTCDay()]}, ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`,
  };
}

/** Âncora estável para títulos (links diretos às seções). */
export function ancora(textoTitulo: string): string {
  return textoTitulo
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
}

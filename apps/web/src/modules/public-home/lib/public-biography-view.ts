import {
  EMPTY_PUBLIC_BIOGRAPHY_VISIBILITY,
  FULL_PUBLIC_BIOGRAPHY_VISIBILITY,
  normalizeBiographyName,
  publicBiographySlug,
  type PublicBiography,
  type PublicBiographyVisibility,
} from '@vl6/domain';
import { biografiaInicial, type BiografiaInicial } from './biografias-iniciais';
import { GESTAO_LEMA } from './institutional-content';
import type { PublicGestao, PublicMateriaDaBiografia } from './load-public-home';
import type { PublicBoardSeat, PublicCommittee } from './public-home';
import { formatPublicCivilDate } from './public-date';

/** Cargo da Gestão, ligado à ficha do Irmão quando ele também foi Venerável. */
export type PublicCargoDaGestao = PublicBoardSeat & {
  /** Endereço da ficha, só para outro Irmão que está na Galeria de Honra. */
  fichaSlug?: string | null;
};

export interface PublicGestaoDoVeneravel {
  nome: string;
  slug: string;
  periodo: string;
  diretoria: PublicCargoDaGestao[];
  comissoes: PublicCommittee[];
  nota: string | null;
}

/** Passo do Irmão: iniciação, elevação, exaltação, Luzes de cada Gestão e graus. */
export interface PublicPassoNaLoja {
  cargo: string;
  gestao: string;
  veneralato: boolean;
  /** Só para ordenar; os graus filosóficos ficam no fim. */
  ano: number;
}

/** Marco da Gestão ou homenagem, com a matéria quando houver. */
export interface PublicMarco {
  titulo: string;
  quando: string | null;
  href: string | null;
}

/**
 * O que a ficha pública do Venerável mostra, no pop-up da Galeria e na
 * página própria (Luís, 20/12/2026 e 31/12/2026). Lista branca:
 * - Irmão vivo: só os blocos que ele deixou ligados, depois de autorizar e
 *   publicar. Sem isso, o que já era público: nome, foto, cargos e Gestões.
 * - Irmão falecido: a trajetória do cadastro fica aberta mesmo sem
 *   biografia escrita. Nome de familiar só com o sim da família.
 * Notícia só entra quando alguém a marca como marco ou homenagem.
 */
export interface PublicBiographyView {
  slug: string;
  /** Nome normalizado, para ligar cargos à ficha. */
  chave: string;
  nome: string;
  fotoUrl: string | null;
  /** A Gestão que ele conduz hoje, com o lema. */
  atual: { nome: string; lema: string } | null;
  /** Texto livre do alto da página, em parágrafos. */
  abertura: string[];
  gestoes: PublicGestaoDoVeneravel[];
  /** Vazio quando só há o Veneralato registrado: repetiria as Gestões. */
  caminho: PublicPassoNaLoja[];
  /** Décadas das Gestões, para a busca (ex.: "1980"). */
  decadas: string[];
  publicada: boolean;
  mestreInstalado: boolean;
  inMemoriam: boolean;
  datas: {
    nascimento: string | null;
    falecimento: string | null;
    cidadeNatal: string | null;
  } | null;
  loja: { lema: string | null; marco: string | null; realizacoes: string[] } | null;
  /** Matérias marcadas como marco de uma Gestão dele. */
  marcos: PublicMarco[];
  homenagens: PublicMarco[];
  /** O bloco da Loja está autorizado: marcos e homenagens podem entrar. */
  mostraLoja: boolean;
  maconica: { titulos: string[]; honrarias: string[] } | null;
  formacao: string[];
  trabalho: string[];
  lattes: string | null;
  instituicoes: string[];
  vida: {
    profissao: string | null;
    servicos: string | null;
    obras: string | null;
  } | null;
  palavras: { pergunta: string; resposta: string }[] | null;
  memoria: {
    texto: string | null;
    frase: string | null;
    assinatura: string | null;
  } | null;
  familia: string | null;
  fontes: string | null;
  atualizadoEm: string | null;
  /** Resumo para o Google e o WhatsApp. */
  descricao: string;
  /** Produções dele aprovadas para o site (Publicações dos Irmãos, 21/12/2026). */
  publicacoes?: Array<{ slug: string; titulo: string; rotulo: string }>;
}

export interface PublicBiographySource {
  /** `null`: Irmão falecido, ainda sem biografia escrita. */
  biography: PublicBiography | null;
  member: {
    id: string;
    nomeCompleto: string;
    fotoUrl: string | null;
    situacao: string;
    dataNascimento: Date | null;
    dataFalecimento: Date | null;
    dataIniciacao: Date | null;
    dataElevacao: Date | null;
    dataExaltacao: Date | null;
    lojaIniciacao: string | null;
    profissao: string | null;
    conjugeNome: string | null;
    filhos: Array<{ nome: string }>;
  };
  titulos: string[];
  honrarias: string[];
  filosofico: string[];
  formacao: string[];
  trabalho: string[];
  lattes: string | null;
  instituicoes: string[];
}

export function slugDaFonte(source: PublicBiographySource): string {
  return source.biography?.slug ?? publicBiographySlug(source.member.nomeCompleto);
}

/** Publicações já apareciam antes de terem chave: só somem se ele desligar. */
export function mostraPublicacoes(source: PublicBiographySource): boolean {
  const bio = source.biography;
  if (bio?.situacaoPublicacao === 'publicado') return bio.mostrar.publicacoes !== false;
  return source.member.situacao === 'falecido';
}

const MES_ANO = new Intl.DateTimeFormat('pt-BR', {
  month: 'long',
  year: 'numeric',
  timeZone: 'America/Sao_Paulo',
});

const DATA_LONGA = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

function dataLonga(value: Date | null): string | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : DATA_LONGA.format(date);
}

function linhas(texto: string | null): string[] {
  return (texto ?? '')
    .split(/\n+/)
    .map((linha) => linha.replace(/^[\s•\-–]+/, '').trim())
    .filter(Boolean);
}

function resumo(texto: string, max = 155): string {
  const limpo = texto.replace(/\s+/g, ' ').trim();
  return limpo.length > max ? `${limpo.slice(0, max - 1).trimEnd()}…` : limpo;
}

/** Uma ficha por Venerável: os anteriores e o que conduz a Loja hoje. */
export function buildPublicBiographyViews(
  gestoes: PublicGestao[],
  sources: PublicBiographySource[],
  materias: PublicMateriaDaBiografia[] = [],
): PublicBiographyView[] {
  const porNome = new Map<string, PublicBiographySource>();
  for (const source of sources) {
    porNome.set(normalizeBiographyName(source.member.nomeCompleto), source);
  }
  const fichas = new Map<string, PublicBiographyView>();
  const emOrdem = [...gestoes]
    .filter((gestao) => gestao.veneravelNome)
    // A atual por último: a ficha dela junta-se à do Veneralato anterior.
    .sort(
      (a, b) =>
        Number(a.vigente) - Number(b.vigente) ||
        new Date(a.periodoInicio).getTime() - new Date(b.periodoInicio).getTime(),
    );
  const passos = passosPorIrmao(gestoes);
  for (const gestao of emOrdem) {
    const chave = normalizeBiographyName(gestao.veneravelNome!);
    let view = fichas.get(chave);
    if (!view) {
      view = viewFrom(gestao.veneravelNome!, porNome.get(chave), passos.get(chave) ?? []);
      fichas.set(chave, view);
    }
    view.fotoUrl = view.fotoUrl ?? gestao.veneravelFotoUrl;
    if (gestao.vigente) {
      view.atual = { nome: gestao.nome, lema: GESTAO_LEMA };
      // O lema já está no alto da página.
      if (view.loja?.lema === GESTAO_LEMA) view.loja.lema = null;
    } else {
      view.gestoes.push(gestaoDoVeneravel(gestao));
      const decada = `${Math.floor(new Date(gestao.periodoInicio).getUTCFullYear() / 10) * 10}`;
      if (!view.decadas.includes(decada)) view.decadas.push(decada);
    }
    if (view.mostraLoja) {
      view.marcos.push(
        ...materias
          .filter((m) => m.biografiaDe === 'gestao' && naGestao(m, gestao))
          .map(marcoDaMateria),
      );
    }
  }
  const views = [...fichas.values()];
  for (const view of views) {
    const dele = materias.filter((m) => m.biografiaDe === view.slug);
    if (dele.length && view.mostraLoja) view.homenagens = dele.map(marcoDaMateria);
    for (const gestao of view.gestoes) {
      gestao.diretoria = ligarFichas(gestao.diretoria, views, view.slug);
    }
    view.descricao = descricaoDe(view);
  }
  // Mais recente primeiro, como a galeria.
  return views.reverse();
}

/** Cargos ligados à ficha de quem também foi Venerável, menos a já aberta. */
export function ligarFichas(
  diretoria: PublicCargoDaGestao[],
  views: PublicBiographyView[],
  aberta?: string,
): PublicCargoDaGestao[] {
  return diretoria.map((seat) => {
    const chave = normalizeBiographyName(seat.nome);
    const ficha = views.find((view) => view.chave === chave);
    if (!ficha) return { ...seat };
    return {
      ...seat,
      fotoUrl: seat.fotoUrl ?? ficha.fotoUrl,
      fichaSlug: ficha.slug === aberta ? null : ficha.slug,
    };
  });
}

function naGestao(materia: PublicMateriaDaBiografia, gestao: PublicGestao): boolean {
  if (!materia.dataPublicacao) return false;
  const dia = materia.dataPublicacao.slice(0, 10);
  return dia >= gestao.periodoInicio.slice(0, 10) && dia <= gestao.periodoFim.slice(0, 10);
}

function marcoDaMateria(materia: PublicMateriaDaBiografia): PublicMarco {
  const mes = materia.dataPublicacao ? MES_ANO.format(new Date(materia.dataPublicacao)) : null;
  return {
    titulo: materia.titulo,
    quando: mes ? mes.charAt(0).toUpperCase() + mes.slice(1) : null,
    href: materia.href,
  };
}

function gestaoDoVeneravel(gestao: PublicGestao): PublicGestaoDoVeneravel {
  return {
    nome: gestao.nome,
    slug: gestao.slug,
    periodo: `De ${formatPublicCivilDate(gestao.periodoInicio)} a ${formatPublicCivilDate(gestao.periodoFim)}.`,
    diretoria: gestao.diretoria.map((seat) => ({ ...seat })),
    comissoes: gestao.comissoes ?? [],
    nota: gestao.nota,
  };
}

/** Vigilâncias e Veneralatos de cada Irmão, do primeiro ao mais recente. */
function passosPorIrmao(gestoes: PublicGestao[]): Map<string, PublicPassoNaLoja[]> {
  const passos = new Map<string, PublicPassoNaLoja[]>();
  const incluir = (nome: string, passo: PublicPassoNaLoja) => {
    const chave = normalizeBiographyName(nome);
    const dele = passos.get(chave) ?? [];
    if (!dele.some((p) => p.cargo === passo.cargo && p.gestao === passo.gestao)) dele.push(passo);
    passos.set(chave, dele);
  };
  const emOrdem = [...gestoes].sort(
    (a, b) => new Date(a.periodoInicio).getTime() - new Date(b.periodoInicio).getTime(),
  );
  for (const gestao of emOrdem) {
    const ano = new Date(gestao.periodoInicio).getUTCFullYear();
    for (const seat of gestao.diretoria) {
      if (!seat.cargo.includes('vigilante')) continue;
      incluir(seat.nome, { cargo: seat.cargoLabel, gestao: gestao.nome, veneralato: false, ano });
    }
    if (gestao.veneravelNome) {
      incluir(gestao.veneravelNome, {
        cargo: 'Venerável Mestre',
        gestao: gestao.nome,
        veneralato: true,
        ano,
      });
    }
  }
  return passos;
}

/** Iniciação, elevação e exaltação, só com o ano. */
function passosMaconicos(
  member: PublicBiographySource['member'] | undefined,
  inicial: BiografiaInicial | null,
): PublicPassoNaLoja[] {
  const anoDe = (data: Date | null | undefined) =>
    data ? new Date(data).getUTCFullYear() : undefined;
  const loja = member?.lojaIniciacao?.trim();
  const doCadastro: Array<[string, string, number | undefined]> = [
    [
      'Iniciação',
      loja ? `Iniciação na ${/^(A\W|Loja\b)/i.test(loja) ? loja : `Loja ${loja}`}` : 'Iniciação',
      anoDe(member?.dataIniciacao),
    ],
    ['Companheiro', 'Companheiro Maçom', anoDe(member?.dataElevacao)],
    ['Mestre', 'Mestre Maçom', anoDe(member?.dataExaltacao)],
  ];
  return doCadastro.flatMap(([inicio, cargo, ano]) => {
    // O fato já noticiado pela Loja diz mais; o cadastro entra onde ele falta.
    const noticiado = inicial?.fatos?.passos.find((passo) => passo.cargo.startsWith(inicio));
    if (noticiado) {
      return [
        {
          cargo: noticiado.cargo,
          gestao: noticiado.quando,
          veneralato: false,
          ano: noticiado.ano,
        },
      ];
    }
    return ano ? [{ cargo, gestao: String(ano), veneralato: false, ano }] : [];
  });
}

/** Os textos da biografia: a salva no Portal ou, sem ela, a inicial da Loja. */
export function textosDe(bio: PublicBiography | null, inicial: BiografiaInicial | null) {
  // O texto da família cria a biografia sozinho: não apaga o da Loja.
  const usaInicial = !bio || (bio.ultimaEdicaoPor === 'familia' && !bio.abertura);
  return {
    abertura: bio?.abertura ?? (usaInicial ? inicial?.abertura : null) ?? null,
    lemaGestao: bio?.lemaGestao ?? (usaInicial ? inicial?.lemaGestao : null) ?? null,
    realizacoes: bio?.realizacoes ?? (usaInicial ? inicial?.realizacoes : null) ?? null,
    cidadeNatal: bio?.cidadeNatal ?? (usaInicial ? inicial?.cidadeNatal : null) ?? null,
    fontes: bio?.fontes ?? (usaInicial ? inicial?.fontes : null) ?? null,
  };
}

function viewFrom(
  nome: string,
  source: PublicBiographySource | undefined,
  cargos: PublicPassoNaLoja[],
): PublicBiographyView {
  const salva = source?.biography ?? null;
  const publicadaNoPortal = salva?.situacaoPublicacao === 'publicado';
  const bio = publicadaNoPortal ? salva : null;
  const inicial = biografiaInicial(nome);
  // Quem salvou, mesmo em rascunho, assumiu o texto no lugar da Loja.
  const usaInicial = Boolean(inicial) && !salva;
  const member = source?.member;
  const falecido = member?.situacao === 'falecido' || Boolean(inicial?.fatos);
  const mostrar: PublicBiographyVisibility = {
    ...EMPTY_PUBLIC_BIOGRAPHY_VISIBILITY,
    ...(bio
      ? bio.mostrar
      : falecido
        ? { ...FULL_PUBLIC_BIOGRAPHY_VISIBILITY, familia: false, palavras: false }
        : { loja: usaInicial }),
  };
  const textos =
    bio || usaInicial
      ? textosDe(bio, inicial)
      : { abertura: null, lemaGestao: null, realizacoes: null, cidadeNatal: null, fontes: null };
  const fatos = falecido ? inicial?.fatos : undefined;

  const palavras =
    mostrar.palavras && !falecido && bio
      ? [
          ['Quem sou eu', bio.quemSou],
          ['O que a minha Gestão deixou', bio.gestaoDeixou],
          ['Uma palavra para quem vem depois', bio.palavraFutura],
        ]
          .filter((par): par is [string, string] => Boolean(par[1]))
          .map(([pergunta, resposta]) => ({ pergunta, resposta }))
      : [];
  const memoria =
    mostrar.palavras && bio && (bio.memoria.texto || bio.memoria.frase)
      ? {
          texto: bio.memoria.texto,
          frase: bio.memoria.frase,
          assinatura: bio.memoria.autorNome
            ? `Escrito por ${bio.memoria.autorNome}${bio.memoria.parentesco ? `, ${bio.memoria.parentesco.toLowerCase()}` : ''}.`
            : 'Texto da Loja.',
        }
      : null;
  const familia = !mostrar.familia
    ? null
    : falecido
      ? (bio?.memoria.nomesFamiliares ?? null)
      : [
          member?.conjugeNome ? `Esposa: ${member.conjugeNome}` : null,
          member?.filhos.length ? `Filhos: ${member.filhos.map((f) => f.nome).join(', ')}` : null,
        ]
          .filter(Boolean)
          .join('. ') || null;
  const loja = {
    lema: textos.lemaGestao,
    marco: bio?.marcoGestao ?? null,
    realizacoes: linhas(textos.realizacoes),
  };
  const titulos = source?.titulos ?? [];
  const honrarias = source?.honrarias ?? [];
  const reconhecidos = normalizeBiographyName([...titulos, ...honrarias].join(' '));
  const maconica = {
    titulos,
    honrarias: [
      ...honrarias,
      ...(fatos?.honrarias ?? []).filter(
        (honra) => !reconhecidos.includes(normalizeBiographyName(honra.split(' ')[0]!)),
      ),
    ],
  };
  const vida = {
    profissao: member?.profissao || fatos?.profissao || null,
    servicos: bio?.servicosComunidade ?? null,
    obras: bio?.obras ?? null,
  };
  const graus = source?.filosofico.length ? source.filosofico : fatos ? [fatos.filosofico] : [];
  const caminho = [
    ...(mostrar.maconica ? passosMaconicos(member, falecido ? inicial : null) : []),
    ...cargos,
    ...(mostrar.filosofico
      ? graus.map((grau) => ({
          cargo: grau,
          gestao: 'Altos Graus',
          veneralato: false,
          ano: Number.MAX_SAFE_INTEGER,
        }))
      : []),
  ].sort((a, b) => a.ano - b.ano);

  return {
    slug: salva?.slug ?? publicBiographySlug(nome),
    chave: normalizeBiographyName(nome),
    nome: member?.nomeCompleto ?? nome,
    fotoUrl: null,
    atual: null,
    abertura: linhas(textos.abertura),
    gestoes: [],
    // Só o Veneralato registrado repetiria as Gestões.
    caminho: caminho.some((passo) => !passo.veneralato) ? caminho : [],
    decadas: [],
    publicada: Boolean(bio) || usaInicial,
    // Todo Venerável é instalado na Cadeira: o título vale para todos.
    mestreInstalado: true,
    inMemoriam: falecido,
    datas: mostrar.datas
      ? {
          nascimento: dataLonga(
            member?.dataNascimento ?? (fatos ? new Date(fatos.nascimento) : null),
          ),
          falecimento: falecido
            ? dataLonga(member?.dataFalecimento ?? (fatos ? new Date(fatos.falecimento) : null))
            : null,
          cidadeNatal: textos.cidadeNatal,
        }
      : null,
    loja: mostrar.loja && (loja.lema || loja.marco || loja.realizacoes.length) ? loja : null,
    marcos: [],
    homenagens: mostrar.loja
      ? (fatos?.homenagens ?? []).map((item) => ({ ...item, href: null }))
      : [],
    mostraLoja: mostrar.loja,
    maconica:
      mostrar.maconica && (maconica.titulos.length || maconica.honrarias.length || bio)
        ? maconica
        : null,
    vida: mostrar.vida && (vida.profissao || vida.servicos || vida.obras) ? vida : null,
    formacao: mostrar.formacao ? (source?.formacao ?? []) : [],
    trabalho: mostrar.trabalho ? (source?.trabalho ?? []) : [],
    lattes: mostrar.lattes ? (source?.lattes ?? null) : null,
    instituicoes: mostrar.instituicoes ? (source?.instituicoes ?? []) : [],
    palavras: palavras.length ? palavras : null,
    memoria,
    familia,
    fontes: textos.fontes,
    // O cache do Next guarda datas como texto: `new Date` aceita os dois.
    atualizadoEm: bio ? new Date(bio.updatedAt).toISOString() : null,
    descricao: '',
  };
}

function descricaoDe(view: PublicBiographyView): string {
  const gestoes = [...view.gestoes.map((gestao) => gestao.nome), view.atual?.nome].filter(Boolean);
  const base = `${view.nome}, Venerável Mestre da Loja Verdadeira Luz nº 06 na${gestoes.length > 1 ? 's Gestões' : ' Gestão'} ${gestoes.join(' e ')}.`;
  const extra =
    view.abertura[0] ??
    view.loja?.marco ??
    view.palavras?.[0]?.resposta ??
    view.memoria?.texto ??
    view.vida?.profissao ??
    null;
  return resumo(extra ? `${base} ${extra}` : base);
}

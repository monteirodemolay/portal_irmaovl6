import { normalizeBiographyName, publicBiographySlug, type PublicBiography } from '@vl6/domain';
import type { PublicGestao } from './load-public-home';
import { formatPublicCivilDate } from './public-date';

/** Vigilante de uma Gestão, ligado à ficha dele quando também foi Venerável. */
export interface PublicVigilante {
  cargo: string;
  nome: string;
  fotoUrl: string | null;
  /** Endereço da ficha, só para quem também está na Galeria de Honra. */
  slug: string | null;
  /** Gestões que ele conduziu depois ou antes, para o rótulo da ligação. */
  gestoes: string[];
}

export interface PublicGestaoDoVeneravel {
  nome: string;
  slug: string;
  periodo: string;
  vigilantes: PublicVigilante[];
  nota: string | null;
}

/** Passo do Irmão na Loja, montado com as Luzes de cada Gestão. */
export interface PublicPassoNaLoja {
  cargo: string;
  gestao: string;
  veneralato: boolean;
}

/**
 * O que a ficha pública do Ex-Venerável mostra, no pop-up da Galeria e na
 * página própria (aprovado por Luís em 20/12/2026 e 31/12/2026). Lista branca: só entram blocos que o Irmão (ou a
 * Administração, para quem partiu) ligou e publicou. Sem biografia
 * publicada, mostra só o que já era público: nome, foto oficial, Gestões e
 * Vigilantes. O convite a contribuir aparece só para o Irmão logado.
 */
export interface PublicBiographyView {
  slug: string;
  nome: string;
  fotoUrl: string | null;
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
  maconica: { iniciacaoAno: number | null; titulos: string[]; honrarias: string[] } | null;
  vida: {
    profissao: string | null;
    formacao: string | null;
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
  biography: PublicBiography;
  member: {
    nomeCompleto: string;
    fotoUrl: string | null;
    situacao: string;
    dataNascimento: Date | null;
    dataFalecimento: Date | null;
    dataIniciacao: Date | null;
    profissao: string | null;
    conjugeNome: string | null;
    filhos: Array<{ nome: string }>;
  };
  titulos: string[];
  honrarias: string[];
  formacao: string | null;
}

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

/** Junta a galeria (Gestões) com as biografias publicadas, uma ficha por Ex-Venerável. */
export function buildPublicBiographyViews(
  gestoes: PublicGestao[],
  sources: PublicBiographySource[],
): PublicBiographyView[] {
  const porNome = new Map<string, PublicBiographySource>();
  for (const source of sources) {
    porNome.set(normalizeBiographyName(source.member.nomeCompleto), source);
  }
  const fichas = new Map<string, PublicBiographyView>();
  const anteriores = gestoes
    .filter((gestao) => !gestao.vigente && gestao.veneravelNome)
    .sort((a, b) => new Date(a.periodoInicio).getTime() - new Date(b.periodoInicio).getTime());
  for (const gestao of anteriores) {
    const nome = gestao.veneravelNome!;
    const chave = normalizeBiographyName(nome);
    const decada = `${Math.floor(new Date(gestao.periodoInicio).getUTCFullYear() / 10) * 10}`;
    const existente = fichas.get(chave);
    if (existente) {
      existente.gestoes.push(gestaoDoVeneravel(gestao));
      if (!existente.decadas.includes(decada)) existente.decadas.push(decada);
      existente.fotoUrl = existente.fotoUrl ?? gestao.veneravelFotoUrl;
      continue;
    }
    const source = porNome.get(chave);
    fichas.set(chave, viewFrom(nome, gestao, decada, source));
  }
  for (const view of fichas.values()) {
    for (const gestao of view.gestoes) {
      for (const vigilante of gestao.vigilantes) {
        const ficha = fichas.get(normalizeBiographyName(vigilante.nome));
        if (!ficha) continue;
        vigilante.slug = ficha.slug;
        vigilante.fotoUrl = vigilante.fotoUrl ?? ficha.fotoUrl;
        vigilante.gestoes = ficha.gestoes.map((dele) => dele.nome);
      }
    }
  }
  const passos = passosPorIrmao(gestoes);
  const views = [...fichas.entries()].map(([chave, view]) => {
    const caminho = passos.get(chave) ?? [];
    view.caminho = caminho.some((passo) => !passo.veneralato) ? caminho : [];
    view.descricao = descricaoDe(view);
    return view;
  });
  // Mais recente primeiro, como a galeria.
  return views.reverse();
}

function gestaoDoVeneravel(gestao: PublicGestao): PublicGestaoDoVeneravel {
  return {
    nome: gestao.nome,
    slug: gestao.slug,
    periodo: `De ${formatPublicCivilDate(gestao.periodoInicio)} a ${formatPublicCivilDate(gestao.periodoFim)}.`,
    vigilantes: gestao.diretoria
      .filter((seat) => seat.cargo.includes('vigilante'))
      .map((seat) => ({
        cargo: seat.cargoLabel,
        nome: seat.nome,
        fotoUrl: seat.fotoUrl,
        slug: null,
        gestoes: [],
      })),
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
    for (const seat of gestao.diretoria) {
      if (!seat.cargo.includes('vigilante')) continue;
      incluir(seat.nome, { cargo: seat.cargoLabel, gestao: gestao.nome, veneralato: false });
    }
    if (gestao.veneravelNome) {
      incluir(gestao.veneravelNome, {
        cargo: 'Venerável Mestre',
        gestao: gestao.nome,
        veneralato: true,
      });
    }
  }
  return passos;
}

function viewFrom(
  nome: string,
  gestao: PublicGestao,
  decada: string,
  source: PublicBiographySource | undefined,
): PublicBiographyView {
  const bio = source?.biography;
  const publicada = bio?.situacaoPublicacao === 'publicado';
  const mostrar = publicada ? bio!.mostrar : null;
  const member = source?.member;
  const falecido = member?.situacao === 'falecido';
  const palavras =
    mostrar?.palavras && !falecido
      ? [
          ['Quem sou eu', bio!.quemSou],
          ['O que a minha Gestão deixou', bio!.gestaoDeixou],
          ['Uma palavra para quem vem depois', bio!.palavraFutura],
        ]
          .filter((par): par is [string, string] => Boolean(par[1]))
          .map(([pergunta, resposta]) => ({ pergunta, resposta }))
      : null;
  const memoria =
    mostrar?.palavras && (bio!.memoria.texto || bio!.memoria.frase)
      ? {
          texto: bio!.memoria.texto,
          frase: bio!.memoria.frase,
          assinatura: bio!.memoria.autorNome
            ? `Escrito por ${bio!.memoria.autorNome}${bio!.memoria.parentesco ? `, ${bio!.memoria.parentesco.toLowerCase()}` : ''}.`
            : 'Texto da Loja.',
        }
      : null;
  const familiaNomes = mostrar?.familia
    ? falecido
      ? bio!.memoria.nomesFamiliares
      : [
          member?.conjugeNome ? `Esposa: ${member.conjugeNome}` : null,
          member?.filhos.length ? `Filhos: ${member.filhos.map((f) => f.nome).join(', ')}` : null,
        ]
          .filter(Boolean)
          .join('. ') || null
    : null;
  const loja = mostrar?.loja
    ? { lema: bio!.lemaGestao, marco: bio!.marcoGestao, realizacoes: linhas(bio!.realizacoes) }
    : null;
  const maconica = mostrar?.maconica
    ? {
        iniciacaoAno: member?.dataIniciacao
          ? new Date(member.dataIniciacao).getUTCFullYear()
          : null,
        titulos: source?.titulos ?? [],
        honrarias: source?.honrarias ?? [],
      }
    : null;
  const vida = mostrar?.vida
    ? {
        profissao: member?.profissao ?? null,
        formacao: source?.formacao ?? null,
        servicos: bio!.servicosComunidade,
        obras: bio!.obras,
      }
    : null;
  const datas = mostrar?.datas
    ? {
        nascimento: dataLonga(member?.dataNascimento ?? null),
        falecimento: falecido ? dataLonga(member?.dataFalecimento ?? null) : null,
        cidadeNatal: bio!.cidadeNatal,
      }
    : null;
  return {
    slug: bio?.slug ?? publicBiographySlug(nome),
    nome: member?.nomeCompleto ?? nome,
    fotoUrl: gestao.veneravelFotoUrl,
    gestoes: [gestaoDoVeneravel(gestao)],
    caminho: [],
    decadas: [decada],
    publicada,
    // Todo Ex-Venerável foi instalado na Cadeira: o título vale para todos.
    mestreInstalado: true,
    inMemoriam: publicada && falecido,
    datas,
    loja: loja && (loja.lema || loja.marco || loja.realizacoes.length) ? loja : null,
    maconica:
      maconica && (maconica.iniciacaoAno || maconica.titulos.length || maconica.honrarias.length)
        ? maconica
        : null,
    vida: vida && (vida.profissao || vida.formacao || vida.servicos || vida.obras) ? vida : null,
    palavras: palavras && palavras.length ? palavras : null,
    memoria,
    familia: familiaNomes,
    fontes: publicada ? bio!.fontes : null,
    // O cache do Next guarda datas como texto: `new Date` aceita os dois.
    atualizadoEm: publicada ? new Date(bio!.updatedAt).toISOString() : null,
    descricao: '',
  };
}

function descricaoDe(view: PublicBiographyView): string {
  const gestoes = view.gestoes.map((gestao) => gestao.nome).join(' e ');
  const base = `${view.nome}, Venerável Mestre da Loja Verdadeira Luz nº 06 na${view.gestoes.length > 1 ? 's Gestões' : ' Gestão'} ${gestoes}.`;
  const extra =
    view.loja?.marco ??
    view.palavras?.[0]?.resposta ??
    view.memoria?.texto ??
    view.vida?.profissao ??
    null;
  return resumo(extra ? `${base} ${extra}` : base);
}

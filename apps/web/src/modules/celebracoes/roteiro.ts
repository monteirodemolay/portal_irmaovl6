import type { Fato } from './fatos';

/**
 * Roteiro do Chanceler (pedido de Luís em 28/12/2026): pronto para ler em
 * Loja e mandar no grupo. Cada linha começa pela data e pelo dia da semana,
 * familiares do mesmo dia ficam juntos, nomes completos com maiúsculas e
 * minúsculas, sem emojis. As frases dos familiares e do fecho variam de
 * semana para semana (sorteio fixo pela semana, o mesmo texto ao reabrir).
 */

export interface EventoDoRoteiro {
  titulo: string;
  /** Data e hora de início. */
  dataInicio: Date;
  local: string | null;
  /** Sessão Magna ou Extraordinária: vai por último no texto. */
  sessaoEspecial: boolean;
}

/**
 * Eventos da semana para o Roteiro do Chanceler (decisão de Luís,
 * 28/12/2026): só os da Loja (paramaçônicas e outros ficam fora), sem as
 * sessões comuns; Sessão Magna e Extraordinária entram, por último no texto.
 */
export function eventoEntraNoRoteiro(evento: {
  tipo: string;
  agendaContext?: string | null;
  sessionType?: string | null;
  grau?: string | null;
}): { entra: boolean; sessaoEspecial: boolean } {
  if (evento.agendaContext && evento.agendaContext !== 'loja') {
    return { entra: false, sessaoEspecial: false };
  }
  if (evento.tipo === 'aniversario') return { entra: false, sessaoEspecial: false };
  if (evento.tipo === 'sessao') {
    const especial =
      evento.sessionType === 'magna' ||
      evento.sessionType === 'extraordinaria' ||
      (!evento.sessionType && evento.grau === 'magna');
    return { entra: especial, sessaoEspecial: especial };
  }
  return { entra: true, sessaoEspecial: false };
}

const DIAS = [
  'domingo',
  'segunda-feira',
  'terça-feira',
  'quarta-feira',
  'quinta-feira',
  'sexta-feira',
  'sábado',
];

const MINUSCULAS = new Set(['da', 'de', 'do', 'das', 'dos', 'e', 'di', 'du', 'del', 'van', 'von']);

/** "ALDO LUIS DA SILVA" e "aldo luis da silva" viram "Aldo Luis da Silva". */
export function nomeFormatado(nome: string): string {
  return nome
    .trim()
    .split(/\s+/)
    .map((parte, i) => {
      const baixa = parte.toLocaleLowerCase('pt-BR');
      if (i > 0 && MINUSCULAS.has(baixa)) return baixa;
      return baixa
        .split(/([-'])/)
        .map((p) => (p.length ? p.charAt(0).toLocaleUpperCase('pt-BR') + p.slice(1) : p))
        .join('');
    })
    .join(' ');
}

function hash(texto: string): number {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function sorteio<T>(lista: readonly T[], semente: string, extra: string | number = ''): T {
  return lista[hash(`${semente}|${extra}`) % lista.length]!;
}

function dataDia(civil: string): string {
  const [, m, d] = civil.split('-');
  const dia = DIAS[new Date(`${civil}T12:00:00Z`).getUTCDay()]!;
  return `${d}/${m}, ${dia}`;
}

function juntar(itens: string[]): string {
  if (itens.length <= 1) return itens.join('');
  // Com vírgula dentro dos itens, a vírgula antes do "e" evita confusão.
  const e = itens.some((i) => i.includes(',')) ? ', e ' : ' e ';
  return `${itens.slice(0, -1).join(', ')}${e}${itens[itens.length - 1]}`;
}

const ABERTURAS = [
  'a Chancelaria tem a alegria de registrar:',
  'comemoramos:',
  'a Chancelaria registra, com alegria:',
] as const;

const INTRO_FAMILIARES = [
  'Não nos esquecendo dos familiares, que tanto sustentam os nossos trabalhos com o seu apoio:',
  'Estendemos as nossas fraternas felicitações às famílias dos nossos Irmãos:',
  'Com a mesma alegria fraterna, saudamos as Cunhadas, os Sobrinhos e os familiares que aniversariam:',
  'Lembramos, com fraterno carinho, dos familiares dos nossos Irmãos:',
  'Também os lares dos nossos Irmãos se alegram nesta semana:',
  'Não poderíamos esquecer das Cunhadas, dos Sobrinhos e dos familiares que aniversariam:',
] as const;

/** Congratulação logo após os aniversários (formal, com linguagem maçônica). */
const CONGRATULACOES = [
  'A todos os aniversariantes, as nossas fraternas congratulações, com votos de saúde, paz e prosperidade.',
  'Que o Grande Arquiteto do Universo derrame as Suas bênçãos sobre os aniversariantes e os seus lares.',
  'Aos aniversariantes e às suas famílias, o nosso fraternal abraço.',
  'Que a Luz que nos une ilumine os caminhos dos aniversariantes e de suas famílias.',
  'Aos aniversariantes, os votos de que o Grande Arquiteto do Universo lhes conceda saúde, sabedoria e longos dias de alegria.',
] as const;

/** Despedida maçônica antes do encerramento do Chanceler. */
const DESPEDIDAS = [
  'Que o Grande Arquiteto do Universo continue a guiar os nossos trabalhos.',
  'Que a Sabedoria, a Força e a Beleza nos acompanhem ao longo desta semana.',
  'Sigamos unidos, em Força e União, sob as bênçãos do Grande Arquiteto do Universo.',
  'Que a Paz, a Harmonia e a Concórdia permaneçam entre nós.',
  'Que a Luz que buscamos ilumine os nossos passos dentro e fora desta Loja.',
  'Que os ideais de Liberdade, Igualdade e Fraternidade sigam orientando as nossas ações.',
  'Que cada um de nós siga lapidando a sua pedra bruta, com fé, trabalho e perseverança.',
  'Que o esquadro e o compasso continuem a nortear as nossas condutas.',
] as const;

function parentesco(f: Fato, plural: boolean): string {
  if (f.kind === 'conjuge') return plural ? 'esposas' : 'esposa';
  if (plural) return 'filhos';
  return f.filhoSexo === 'F' ? 'filha' : f.filhoSexo === 'M' ? 'filho' : 'filho(a)';
}

/** Familiares do mesmo Irmão no mesmo dia: "A e B, filhos do nosso Ir. X". */
function pessoasDoIrmao(grupo: Fato[]): string {
  const irmao = `do Ir. ${nomeFormatado(grupo[0]!.irmaoNome)}`;
  const nomes = grupo.map((f) => nomeFormatado(f.nome));
  const mesmos = grupo.every((f) => f.kind === grupo[0]!.kind);
  if (grupo.length === 1) return `${nomes[0]}, ${parentesco(grupo[0]!, false)} ${irmao}`;
  if (mesmos && grupo[0]!.kind === 'filho') {
    const todasFilhas = grupo.every((f) => f.filhoSexo === 'F');
    return `${juntar(nomes)}, ${todasFilhas ? 'filhas' : 'filhos'} ${irmao}`;
  }
  // Esposa e filhos juntos.
  const partes = grupo.map((f, i) => `${nomes[i]}, ${parentesco(f, false)}`);
  return `${juntar(partes)} ${irmao}`;
}

function hora(data: Date): string {
  const [h, m] = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
    .format(data)
    .split(':');
  return m === '00' ? `${Number(h)}h` : `${Number(h)}h${m}`;
}

function civilSP(data: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(data);
}

function linhaEvento(e: EventoDoRoteiro): string {
  const local = e.local?.trim() ? ` Local: ${e.local.trim()}.` : '';
  return `• ${dataDia(civilSP(e.dataInicio))}, às ${hora(e.dataInicio)}: ${e.titulo.trim().replace(/\.$/, '')}.${local}`;
}

export function montarRoteiro(
  fatos: Fato[],
  rotuloSemana: string,
  eventos: EventoDoRoteiro[] = [],
  semente: string = rotuloSemana,
): string {
  const porData = (a: Fato, b: Fato) =>
    a.civil !== b.civil ? (a.civil < b.civil ? -1 : 1) : a.nome.localeCompare(b.nome);
  const nasc = fatos.filter((f) => f.kind === 'nascimento').sort(porData);
  const inic = fatos.filter((f) => f.kind === 'iniciacao').sort(porData);
  const fam = fatos.filter((f) => f.kind === 'conjuge' || f.kind === 'filho').sort(porData);
  const ordenados = [...eventos].sort((a, b) => +a.dataInicio - +b.dataInicio);
  const outros = ordenados.filter((e) => !e.sessaoEspecial);
  const especiais = ordenados.filter((e) => e.sessaoEspecial);

  const partes: string[] = [
    'Venerável Mestre, meus Irmãos,',
    '',
    `Nesta semana, de ${rotuloSemana}, ${sorteio(ABERTURAS, semente, 'abertura')}`,
  ];

  if (nasc.length) {
    partes.push('', '*Aniversários dos Irmãos*');
    for (const f of nasc) {
      const quem = `Ir. ${nomeFormatado(f.nome)}`;
      partes.push(
        `• ${dataDia(f.civil)}: ${f.anos ? `${quem}, que completa ${f.anos} anos` : `aniversário do ${quem}`}.`,
      );
    }
  }

  if (inic.length) {
    partes.push('', '*Aniversários de Iniciação*');
    for (const f of inic) {
      const quem = `Ir. ${nomeFormatado(f.nome)}`;
      partes.push(
        `• ${dataDia(f.civil)}: ${
          f.anos
            ? `${quem}, que completa ${f.anos} ${f.anos === 1 ? 'ano' : 'anos'} de Iniciação na Maçonaria`
            : `aniversário de Iniciação do ${quem}`
        }.`,
      );
    }
  }

  if (fam.length) {
    partes.push('', '*Familiares dos Irmãos*', sorteio(INTRO_FAMILIARES, semente, 'intro'));
    // Linha simples por dia; a variação fica só na frase de chamada (Luís, 28/12).
    for (const civil of [...new Set(fam.map((f) => f.civil))]) {
      const porIrmao = new Map<string, Fato[]>();
      for (const f of fam.filter((x) => x.civil === civil)) {
        porIrmao.set(f.memberId, [...(porIrmao.get(f.memberId) ?? []), f]);
      }
      const pessoas = juntar([...porIrmao.values()].map((g) => pessoasDoIrmao(g)));
      partes.push(`• ${dataDia(civil)}: ${pessoas}.`);
    }
  }

  if (!nasc.length && !inic.length && !fam.length) {
    partes.push('', 'Não há aniversários registrados nesta semana.');
  } else {
    partes.push('', sorteio(CONGRATULACOES, semente, 'fecho'));
  }

  if (outros.length) {
    partes.push('', '*Outros compromissos da semana*', ...outros.map(linhaEvento));
  }

  if (especiais.length) {
    partes.push(
      '',
      especiais.length > 1 ? '*Sessões especiais*' : '*Sessão especial*',
      ...especiais.map(linhaEvento),
    );
  }

  partes.push(
    '',
    sorteio(DESPEDIDAS, semente, 'despedida'),
    '',
    'É o que tenho a informar, Venerável Mestre.',
  );
  return partes.join('\n');
}

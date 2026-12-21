import type { ModificacaoWix } from './wix-metricas';
import { diaEHora, normalizarCaminho } from './colecoes';
import type { NomeDoBloco } from './bloco';

/**
 * Um lote de acessos: as páginas de uma visita, juntadas no navegador e
 * enviadas de uma vez (ao sair da aba ou a cada 15 páginas). Assim cada
 * visita vira uma gravação no Wix, não uma por página.
 */
export interface PaginaDoLote {
  caminho: string;
  /** Hora em que a página foi aberta (milissegundos), segundo o aparelho. */
  em: number;
}

export interface LoteDeAcesso {
  tenantId: string;
  onde: NomeDoBloco;
  userId: string | null;
  aparelho: { tipo: string; sistema: string; navegador: string };
  paginas: PaginaDoLote[];
  novaVisita: boolean;
  novoVisitanteHoje: boolean;
  origem: string | null;
  /** Cliques de contato no lote, por canal (WhatsApp, E-mail, Telefone, Formulário). */
  contatos?: Record<string, number>;
}

/** Canais de contato aceitos; qualquer outro texto é ignorado. */
export const CANAIS_DE_CONTATO = ['WhatsApp', 'E-mail', 'Telefone', 'Formulário'] as const;
/** Teto por lote, para um clique repetido não inflar a conta. */
export const MAX_CONTATOS_POR_CANAL = 5;

/** Lê os contatos enviados pelo navegador, só nos canais aceitos e com teto. */
export function lerContatos(valor: unknown): Record<string, number> {
  const r: Record<string, number> = {};
  if (!valor || typeof valor !== 'object') return r;
  for (const canal of CANAIS_DE_CONTATO) {
    const n = (valor as Record<string, unknown>)[canal];
    if (typeof n === 'number' && Number.isFinite(n) && n >= 1) {
      r[canal] = Math.min(MAX_CONTATOS_POR_CANAL, Math.floor(n));
    }
  }
  return r;
}

/** Tela da Gestão (trabalho da Administração), contada à parte do uso do Portal. */
export function ehTelaDaGestao(caminho: string): boolean {
  return caminho === '/admin' || caminho.startsWith('/admin/');
}

export const MAX_PAGINAS_POR_LOTE = 40;
/** Quantas páginas recentes de cada Irmão ficam no mês (o card mostra 60). */
export const MAX_RECENTES_POR_MES = 300;

/**
 * Chave segura para o Wix: o ponto separa níveis no caminho do campo, então
 * vira "․" (ponto de aparência igual). `$` no início também não é aceito.
 */
export function chaveWix(texto: string): string {
  const limpo = texto.replace(/\./g, '\u2024').replace(/^\$/, '\uFF04').trim();
  return limpo || '-';
}

/** Volta a chave guardada para o texto original (para mostrar na tela). */
export function textoDaChave(chave: string): string {
  return chave.replace(/\u2024/g, '.').replace(/^\uFF04/, '$');
}

export function idDia(tenantId: string, dia: string): string {
  return `${tenantId}_${dia}`;
}

export function idIrmaoMes(tenantId: string, userId: string, mes: string): string {
  return `${tenantId}_${userId}_${mes}`;
}

export function idMes(tenantId: string, mes: string): string {
  return `${tenantId}_${mes}`;
}

export function idConfig(tenantId: string, nome: 'irmaos' | 'estado'): string {
  return `${tenantId}_${nome}`;
}

export function mesDoDia(dia: string): string {
  return dia.slice(0, 7);
}

function soma(fieldPath: string, value: number): ModificacaoWix {
  return { fieldPath, action: 'INCREMENT_FIELD', incrementFieldOptions: { value } };
}

function troca(fieldPath: string, value: unknown): ModificacaoWix {
  return { fieldPath, action: 'SET_FIELD', setFieldOptions: { value } };
}

/** Junta somas repetidas no mesmo campo numa só. */
function juntarSomas(lista: Array<[string, number]>): ModificacaoWix[] {
  const mapa = new Map<string, number>();
  for (const [campo, valor] of lista) mapa.set(campo, (mapa.get(campo) ?? 0) + valor);
  return [...mapa].map(([campo, valor]) => soma(campo, valor));
}

/** Páginas válidas do lote, com a hora corrigida se o relógio do aparelho estiver errado. */
export function paginasValidas(
  lote: LoteDeAcesso,
  agora: Date,
): Array<PaginaDoLote & { quando: Date }> {
  const limiteAntigo = agora.getTime() - 12 * 3_600_000;
  return lote.paginas
    .filter(
      (p) =>
        typeof p.caminho === 'string' &&
        p.caminho.startsWith('/') &&
        !p.caminho.startsWith('/api/'),
    )
    .slice(0, MAX_PAGINAS_POR_LOTE)
    .map((p) => {
      const em =
        Number.isFinite(p.em) && p.em >= limiteAntigo && p.em <= agora.getTime()
          ? p.em
          : agora.getTime();
      return { caminho: normalizarCaminho(p.caminho), em, quando: new Date(em) };
    });
}

export interface GravacoesDoLote {
  /** Um item por dia tocado pelo lote (normalmente só hoje). */
  dias: Array<{ id: string; dia: string; semana: number; modificacoes: ModificacaoWix[] }>;
  /** Irmão logado: o item do mês e o resumo geral dele. */
  irmao: null | {
    meses: Array<{ id: string; mes: string; modificacoes: ModificacaoWix[] }>;
    geral: ModificacaoWix[];
  };
}

/**
 * Transforma o lote nas somas que vão para o Wix. Função pura, testada:
 * não lê nada, só monta as modificações.
 */
export function montarGravacoes(lote: LoteDeAcesso, agora: Date): GravacoesDoLote {
  const paginas = paginasValidas(lote, agora);
  const porDia = new Map<string, { semana: number; somas: Array<[string, number]> }>();
  const b = `bloco.${lote.onde}`;
  const { tipo, sistema, navegador } = lote.aparelho;
  let primeira = true;

  for (const p of paginas) {
    const { dia, hora, semana } = diaEHora(p.quando);
    const grupo = porDia.get(dia) ?? { semana, somas: [] };
    grupo.somas.push(
      [`${b}.total`, 1],
      [`${b}.paginas.${chaveWix(p.caminho)}`, 1],
      [`${b}.horas.${hora}`, 1],
      [`${b}.tipos.${chaveWix(tipo)}`, 1],
      [`${b}.sistemas.${chaveWix(sistema)}`, 1],
      [`${b}.navegadores.${chaveWix(navegador)}`, 1],
    );
    if (lote.userId) grupo.somas.push([`${b}.irmaos.${chaveWix(lote.userId)}`, 1]);
    if (primeira) {
      if (lote.novaVisita) {
        grupo.somas.push(
          [`${b}.visitas`, 1],
          [`${b}.origens.${chaveWix(lote.origem ?? 'Direto')}`, 1],
          [`${b}.entradas.${chaveWix(p.caminho)}`, 1],
        );
      }
      if (lote.novoVisitanteHoje) grupo.somas.push([`${b}.visitantes`, 1]);
      primeira = false;
    }
    porDia.set(dia, grupo);
  }

  const contatos = Object.entries(lote.contatos ?? {}).filter(([, n]) => n > 0);
  if (contatos.length > 0) {
    const { dia, semana } = diaEHora(agora);
    const grupo = porDia.get(dia) ?? { semana, somas: [] };
    for (const [canal, n] of contatos) grupo.somas.push([`${b}.contatos.${chaveWix(canal)}`, n]);
    porDia.set(dia, grupo);
  }

  const dias = [...porDia].map(([dia, g]) => ({
    id: idDia(lote.tenantId, dia),
    dia,
    semana: g.semana,
    modificacoes: [troca('bloco.semana', g.semana), ...juntarSomas(g.somas)],
  }));

  if (!lote.userId || paginas.length === 0) return { dias, irmao: null };

  const aparelhoTexto = `${tipo} · ${sistema} · ${navegador}`;
  const ultima = paginas[paginas.length - 1]!;
  const porMes = new Map<
    string,
    { somas: Array<[string, number]>; recentes: ModificacaoWix[]; ultima: (typeof paginas)[number] }
  >();
  for (const p of paginas) {
    const { dia } = diaEHora(p.quando);
    const mes = mesDoDia(dia);
    const grupo = porMes.get(mes) ?? { somas: [], recentes: [], ultima: p };
    grupo.somas.push(
      ['total', 1],
      [`contagens.dias.${dia}`, 1],
      [`contagens.paginas.${chaveWix(p.caminho)}`, 1],
    );
    grupo.recentes.push(
      troca(`recentes.${p.em}`, { caminho: p.caminho, onde: lote.onde, aparelho: aparelhoTexto }),
    );
    grupo.ultima = p;
    porMes.set(mes, grupo);
  }
  const meses = [...porMes].map(([mes, g]) => ({
    id: idIrmaoMes(lote.tenantId, lote.userId!, mes),
    mes,
    modificacoes: [
      troca('userId', lote.userId),
      troca('mes', mes),
      troca('ultimoAcesso', g.ultima.quando.toISOString()),
      troca('ultimaTela', g.ultima.caminho),
      troca('ultimoAparelho', aparelhoTexto),
      ...juntarSomas(g.somas),
      ...g.recentes,
    ],
  }));

  const u = `valor.${chaveWix(lote.userId)}`;
  const geral: ModificacaoWix[] = [
    soma(`${u}.total`, paginas.length),
    troca(`${u}.ultimoAcesso`, ultima.quando.toISOString()),
    troca(`${u}.ultimaTela`, ultima.caminho),
    troca(`${u}.ultimoAparelho`, aparelhoTexto),
  ];
  return { dias, irmao: { meses, geral } };
}

/** Se o mês do Irmão passou do limite de páginas recentes, devolve só as mais novas. */
export function aparar(recentes: unknown): Record<string, unknown> | null {
  if (!recentes || typeof recentes !== 'object') return null;
  const chaves = Object.keys(recentes as Record<string, unknown>);
  if (chaves.length <= MAX_RECENTES_POR_MES + 50) return null;
  const manter = chaves.sort((a, b) => Number(b) - Number(a)).slice(0, MAX_RECENTES_POR_MES);
  const r = recentes as Record<string, unknown>;
  return Object.fromEntries(manter.map((k) => [k, r[k]]));
}

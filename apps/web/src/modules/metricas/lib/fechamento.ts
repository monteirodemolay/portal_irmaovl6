import 'server-only';
import { Timestamp } from 'firebase-admin/firestore';
import { getAdminFirestore } from '@vl6/infra';
import { COLECAO_ACESSOS, COLECAO_DIARIO, COLECAO_IRMAO_ACESSO, diaEHora } from './colecoes';
import { mesesParaTras, somarBlocos, type Bloco } from './leitura';
import { NOMES_DOS_BLOCOS, lerBlocoGuardado } from './bloco';
import {
  MAX_RECENTES_POR_MES,
  chaveWix,
  idConfig,
  idDia,
  idIrmaoMes,
  idMes,
  mesDoDia,
} from './lote';
import {
  COLECAO_WIX_CONFIG,
  COLECAO_WIX_DIA,
  COLECAO_WIX_IRMAO_MES,
  COLECAO_WIX_MES,
  alterarItem,
  consultarItens,
  obterItem,
  removerItens,
  salvarItem,
  type ConfigWixMetricas,
  type DadosWix,
  type ModificacaoWix,
} from './wix-metricas';

/**
 * Detalhe guardado: o mês atual e os 3 anteriores inteiros (Luís, 20/12/2026:
 * "detalhe por 3 meses"), o que cobre os 90 dias que o card mostra. Depois
 * disso fica só o resumo do mês, para sempre.
 */
export const MESES_DE_DETALHE = 3;
/** Páginas guardadas no resumo do mês (as mais abertas), para o item não crescer sem fim. */
const MAX_PAGINAS_NO_RESUMO = 300;

function codificarMapa(m: Record<string, number>, limite?: number): Record<string, number> {
  const entradas = Object.entries(m).sort((a, b) => b[1] - a[1]);
  return Object.fromEntries(
    (limite ? entradas.slice(0, limite) : entradas).map(([k, v]) => [chaveWix(k), v]),
  );
}

/** Bloco pronto para gravar no Wix (chaves seguras, páginas limitadas). */
export function codificarBloco(b: Bloco): Record<string, unknown> {
  return {
    total: b.total,
    visitas: b.visitas,
    visitantes: b.visitantes,
    paginas: codificarMapa(b.paginas, MAX_PAGINAS_NO_RESUMO),
    horas: codificarMapa(b.horas),
    tipos: codificarMapa(b.tipos),
    sistemas: codificarMapa(b.sistemas),
    navegadores: codificarMapa(b.navegadores),
    origens: codificarMapa(b.origens),
    irmaos: codificarMapa(b.irmaos),
    contatos: codificarMapa(b.contatos),
    entradas: codificarMapa(b.entradas, MAX_PAGINAS_NO_RESUMO),
  };
}

/** Primeiro mês que ainda guarda detalhe (AAAA-MM). */
export function primeiroMesComDetalhe(agora: Date): string {
  return mesesParaTras(MESES_DE_DETALHE + 1, agora).at(-1)!;
}

/** Monta e grava o resumo permanente de um mês a partir do detalhe. */
async function fecharMes(
  cfg: ConfigWixMetricas,
  tenantId: string,
  mes: string,
  agora: Date,
): Promise<boolean> {
  const [dias, irmaosMes, anterior] = await Promise.all([
    consultarItens(cfg, COLECAO_WIX_DIA, { _id: { $startsWith: `${tenantId}_${mes}-` } }, 40),
    consultarItens(cfg, COLECAO_WIX_IRMAO_MES, {
      _id: { $startsWith: `${tenantId}_` },
      mes: { $eq: mes },
    }),
    obterItem(cfg, COLECAO_WIX_MES, idMes(tenantId, mes)),
  ]);
  if (dias.length === 0 && irmaosMes.length === 0) return false;
  const blocos = dias.map((d) => (d.bloco ?? {}) as Record<string, unknown>);
  const resumos = Object.fromEntries(
    NOMES_DOS_BLOCOS.map((nome) => [
      nome,
      codificarBloco(somarBlocos(blocos.map((b) => lerBlocoGuardado(b[nome])))),
    ]),
  );
  const irmaos: Record<
    string,
    { total: number; ultimoAcesso: string | null; ultimaTela: string | null }
  > = {};
  for (const i of irmaosMes) {
    if (typeof i.userId !== 'string') continue;
    irmaos[chaveWix(i.userId)] = {
      total: typeof i.total === 'number' ? i.total : 0,
      ultimoAcesso: typeof i.ultimoAcesso === 'string' ? i.ultimoAcesso : null,
      ultimaTela: typeof i.ultimaTela === 'string' ? i.ultimaTela : null,
    };
  }
  await salvarItem(cfg, COLECAO_WIX_MES, idMes(tenantId, mes), {
    mes,
    ...resumos,
    irmaos,
    fechadoEm: typeof anterior?.fechadoEm === 'string' ? anterior.fechadoEm : agora.toISOString(),
  });
  return true;
}

/**
 * Fecha os meses que já acabaram e ainda têm detalhe (refaz os resumos
 * enquanto o detalhe existe, para pegar visitas que chegaram atrasadas) e
 * apaga o detalhe que passou do prazo. O resumo do mês nunca é apagado.
 */
export async function fecharEMLimpar(
  cfg: ConfigWixMetricas,
  tenantId: string,
  agora = new Date(),
): Promise<{ mesesFechados: string[]; diasApagados: number; mesesDeIrmaoApagados: number }> {
  const mesAtual = mesDoDia(diaEHora(agora).dia);
  const primeiro = primeiroMesComDetalhe(agora);

  // Meses que ainda têm detalhe e já acabaram: a lista vem do próprio detalhe.
  const diasGuardados = await consultarItens(
    cfg,
    COLECAO_WIX_DIA,
    { _id: { $startsWith: `${tenantId}_` } },
    400,
  );
  const meses = [
    ...new Set(
      diasGuardados.map((d) => mesDoDia(String(d.dia ?? ''))).filter((m) => m && m < mesAtual),
    ),
  ].sort();
  const mesesFechados: string[] = [];
  for (const mes of meses) {
    if (await fecharMes(cfg, tenantId, mes, agora)) mesesFechados.push(mes);
  }

  // Apaga só o detalhe de meses que já têm o resumo gravado.
  const vencidosDia = diasGuardados.filter((d) => String(d.dia ?? '') < `${primeiro}-01`);
  const mesesVencidos = [...new Set(vencidosDia.map((d) => mesDoDia(String(d.dia))))];
  const comResumo = new Set<string>();
  for (const mes of mesesVencidos) {
    if (await obterItem(cfg, COLECAO_WIX_MES, idMes(tenantId, mes))) comResumo.add(mes);
  }
  const idsDia = vencidosDia
    .filter((d) => comResumo.has(mesDoDia(String(d.dia))))
    .map((d) => String(d._id));
  const diasApagados = idsDia.length ? await removerItens(cfg, COLECAO_WIX_DIA, idsDia) : 0;

  const irmaosVencidos = await consultarItens(cfg, COLECAO_WIX_IRMAO_MES, {
    _id: { $startsWith: `${tenantId}_` },
    mes: { $lt: primeiro },
  });
  const idsIrmao: string[] = [];
  for (const i of irmaosVencidos) {
    const mes = String(i.mes ?? '');
    if (comResumo.has(mes) || (await obterItem(cfg, COLECAO_WIX_MES, idMes(tenantId, mes)))) {
      comResumo.add(mes);
      idsIrmao.push(String(i._id));
    }
  }
  const mesesDeIrmaoApagados = idsIrmao.length
    ? await removerItens(cfg, COLECAO_WIX_IRMAO_MES, idsIrmao)
    : 0;

  return { mesesFechados, diasApagados, mesesDeIrmaoApagados };
}

function somasDoBloco(prefixo: string, bloco: Bloco): ModificacaoWix[] {
  const mods: ModificacaoWix[] = [];
  const soma = (campo: string, valor: number) => {
    if (valor)
      mods.push({
        fieldPath: campo,
        action: 'INCREMENT_FIELD',
        incrementFieldOptions: { value: valor },
      });
  };
  soma(`${prefixo}.total`, bloco.total);
  soma(`${prefixo}.visitas`, bloco.visitas);
  soma(`${prefixo}.visitantes`, bloco.visitantes);
  for (const nome of [
    'paginas',
    'horas',
    'tipos',
    'sistemas',
    'navegadores',
    'origens',
    'irmaos',
    'contatos',
    'entradas',
  ] as const) {
    for (const [k, v] of Object.entries(bloco[nome])) soma(`${prefixo}.${nome}.${chaveWix(k)}`, v);
  }
  return mods;
}

/** Envia modificações em partes, para não mandar um pedido grande demais ao Wix. */
async function alterarEmPartes(
  cfg: ConfigWixMetricas,
  colecao: string,
  id: string,
  base: DadosWix,
  mods: ModificacaoWix[],
): Promise<void> {
  for (let i = 0; i < mods.length; i += 100) {
    await alterarItem(cfg, colecao, id, base, mods.slice(i, i + 100));
  }
}

/**
 * Tempo de cópia por rodada. A função da limpeza tem 60 s ao todo; o que não
 * couber fica para a rodada da noite seguinte, que continua de onde parou.
 */
const PRAZO_DA_COPIA_MS = 35_000;

export type ResultadoDaCopia = {
  migrado: boolean;
  /** A rodada parou pelo prazo; a próxima continua. */
  parcial?: boolean;
  /** Partes copiadas nesta rodada (dias, meses de Irmãos e resumo geral). */
  copiadasAgora?: number;
  dias?: number;
  acessos?: number;
  irmaos?: number;
};

/**
 * Cópia única do que as Métricas guardaram no Firestore (desde 19/12/2026)
 * para o Wix. A marca final fica em PortalMetricasConfig (`migradoEm`); cada
 * parte copiada também fica marcada (`copiados`), para a cópia poder parar
 * pelo prazo e continuar na rodada seguinte sem somar nada duas vezes (21/12/2026).
 * Os registros antigos do Firestore saem depois pela limpeza de 12 meses.
 */
export async function migrarDoFirestore(
  cfg: ConfigWixMetricas,
  tenantId: string,
  agora = new Date(),
  prazoMs = PRAZO_DA_COPIA_MS,
): Promise<ResultadoDaCopia> {
  const idEstado = idConfig(tenantId, 'estado');
  const estado = await obterItem(cfg, COLECAO_WIX_CONFIG, idEstado);
  const valorEstado = (estado?.valor ?? {}) as Record<string, unknown>;
  if (typeof valorEstado.migradoEm === 'string') return { migrado: false };

  const copiados = (valorEstado.copiados ?? {}) as Record<string, unknown>;
  const inicio = Date.now();
  let copiadasAgora = 0;
  const semTempo = () => Date.now() - inicio > prazoMs;
  const parou = (): ResultadoDaCopia => ({ migrado: false, parcial: true, copiadasAgora });
  const marcar = async (chave: string) => {
    await alterarItem(cfg, COLECAO_WIX_CONFIG, idEstado, { valor: {} }, [
      { fieldPath: `valor.copiados.${chave}`, action: 'SET_FIELD', setFieldOptions: { value: true } },
    ]);
    copiadasAgora += 1;
  };

  const db = getAdminFirestore();
  const [diarios, acessos, resumos] = await Promise.all([
    db.collection(COLECAO_DIARIO).where('tenantId', '==', tenantId).get(),
    db.collection(COLECAO_ACESSOS).where('tenantId', '==', tenantId).get(),
    db.collection(COLECAO_IRMAO_ACESSO).where('tenantId', '==', tenantId).get(),
  ]);

  // 1. Resumo de cada dia: soma no item do dia (junta com o que já chegou ao Wix).
  for (const doc of diarios.docs) {
    const d = doc.data() as Record<string, unknown>;
    const dia = String(d.dia ?? '');
    if (!dia) continue;
    const chaveDia = `dia_${chaveWix(dia)}`;
    if (copiados[chaveDia]) continue;
    if (semTempo()) return parou();
    const semana = typeof d.semana === 'number' ? d.semana : new Date(`${dia}T12:00:00`).getDay();
    const mods: ModificacaoWix[] = [
      { fieldPath: 'bloco.semana', action: 'SET_FIELD', setFieldOptions: { value: semana } },
      ...somasDoBloco('bloco.site', lerBlocoGuardado(d.site)),
      ...somasDoBloco('bloco.portal', lerBlocoGuardado(d.portal)),
    ];
    await alterarEmPartes(
      cfg,
      COLECAO_WIX_DIA,
      idDia(tenantId, dia),
      { dia, bloco: { semana } },
      mods,
    );
    await marcar(chaveDia);
  }

  // 2. Páginas de cada Irmão, por mês, com as mais recentes.
  const porIrmaoMes = new Map<
    string,
    { userId: string; mes: string; lista: Array<Record<string, unknown>> }
  >();
  for (const doc of acessos.docs) {
    const a = doc.data() as Record<string, unknown>;
    if (typeof a.userId !== 'string' || !(a.timestamp instanceof Timestamp)) continue;
    const mes = mesDoDia(diaEHora(a.timestamp.toDate()).dia);
    const chave = `${a.userId}|${mes}`;
    const g = porIrmaoMes.get(chave) ?? { userId: a.userId, mes, lista: [] };
    g.lista.push(a);
    porIrmaoMes.set(chave, g);
  }
  for (const g of porIrmaoMes.values()) {
    const chaveIrmaoMes = `mes_${chaveWix(g.userId)}_${g.mes}`;
    if (copiados[chaveIrmaoMes]) continue;
    if (semTempo()) return parou();
    g.lista.sort(
      (x, y) => (x.timestamp as Timestamp).toMillis() - (y.timestamp as Timestamp).toMillis(),
    );
    const contar = new Map<string, number>();
    const somar = (campo: string) => contar.set(campo, (contar.get(campo) ?? 0) + 1);
    for (const a of g.lista) {
      const quando = (a.timestamp as Timestamp).toDate();
      somar('total');
      somar(`contagens.dias.${diaEHora(quando).dia}`);
      somar(`contagens.paginas.${chaveWix(String(a.caminho ?? '/'))}`);
    }
    const mods: ModificacaoWix[] = [...contar].map(([campo, valor]) => ({
      fieldPath: campo,
      action: 'INCREMENT_FIELD' as const,
      incrementFieldOptions: { value: valor },
    }));
    const ultima = g.lista.at(-1)!;
    const aparelho = (a: Record<string, unknown>) =>
      `${String(a.tipo ?? '')} · ${String(a.sistema ?? '')} · ${String(a.navegador ?? '')}`;
    mods.push(
      { fieldPath: 'userId', action: 'SET_FIELD', setFieldOptions: { value: g.userId } },
      { fieldPath: 'mes', action: 'SET_FIELD', setFieldOptions: { value: g.mes } },
      ...g.lista.slice(-MAX_RECENTES_POR_MES).map((a) => ({
        fieldPath: `recentes.${(a.timestamp as Timestamp).toMillis()}`,
        action: 'SET_FIELD' as const,
        setFieldOptions: {
          value: {
            caminho: String(a.caminho ?? ''),
            onde: String(a.onde ?? ''),
            aparelho: aparelho(a),
          },
        },
      })),
    );
    // Último acesso: só troca se o do Wix for mais antigo.
    const id = idIrmaoMes(tenantId, g.userId, g.mes);
    const atual = await obterItem(cfg, COLECAO_WIX_IRMAO_MES, id);
    const quandoUltima = (ultima.timestamp as Timestamp).toDate().toISOString();
    if (!(typeof atual?.ultimoAcesso === 'string' && atual.ultimoAcesso > quandoUltima)) {
      mods.push(
        {
          fieldPath: 'ultimoAcesso',
          action: 'SET_FIELD',
          setFieldOptions: { value: quandoUltima },
        },
        {
          fieldPath: 'ultimaTela',
          action: 'SET_FIELD',
          setFieldOptions: { value: String(ultima.caminho ?? '') },
        },
        {
          fieldPath: 'ultimoAparelho',
          action: 'SET_FIELD',
          setFieldOptions: { value: aparelho(ultima) },
        },
      );
    }
    await alterarEmPartes(
      cfg,
      COLECAO_WIX_IRMAO_MES,
      id,
      { total: 0, contagens: {}, recentes: {} },
      mods,
    );
    await marcar(chaveIrmaoMes);
  }

  // 3. Resumo geral de cada Irmão (total e último acesso).
  if (!copiados.geral) {
    if (semTempo()) return parou();
    const idIrmaos = idConfig(tenantId, 'irmaos');
    const geral = await obterItem(cfg, COLECAO_WIX_CONFIG, idIrmaos);
    const valor = { ...((geral?.valor ?? {}) as Record<string, Record<string, unknown>>) };
    for (const doc of resumos.docs) {
      const r = doc.data() as Record<string, unknown>;
      const chave = chaveWix(doc.id);
      const noWix = valor[chave] ?? {};
      const ultimoFs =
        r.ultimoAcesso instanceof Timestamp ? r.ultimoAcesso.toDate().toISOString() : null;
      const ultimoWix = typeof noWix.ultimoAcesso === 'string' ? noWix.ultimoAcesso : null;
      const fsMaisNovo = ultimoFs && (!ultimoWix || ultimoFs > ultimoWix);
      valor[chave] = {
        total:
          (typeof noWix.total === 'number' ? noWix.total : 0) +
          (typeof r.total === 'number' ? r.total : 0),
        ultimoAcesso: fsMaisNovo ? ultimoFs : ultimoWix,
        ultimaTela: fsMaisNovo ? (r.ultimaTela ?? null) : (noWix.ultimaTela ?? null),
        ultimoAparelho: fsMaisNovo ? (r.ultimoAparelho ?? null) : (noWix.ultimoAparelho ?? null),
      };
    }
    await salvarItem(cfg, COLECAO_WIX_CONFIG, idIrmaos, { valor });
    await marcar('geral');
  }

  await alterarItem(cfg, COLECAO_WIX_CONFIG, idEstado, { valor: {} }, [
    { fieldPath: 'valor.migradoEm', action: 'SET_FIELD', setFieldOptions: { value: agora.toISOString() } },
  ]);
  return {
    migrado: true,
    copiadasAgora,
    dias: diarios.size,
    acessos: acessos.size,
    irmaos: resumos.size,
  };
}

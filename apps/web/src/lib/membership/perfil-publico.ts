/**
 * Regras puras do perfil do Irmão visto por outro Irmão (mock-up aprovado
 * em 18/12/2026): linha do tempo maçônica, números em destaque, "Em comum
 * com você" e cartão de contato (vCard). Só recebe o que o perfil público
 * já entrega, então nada aqui amplia o que um Irmão vê do outro.
 */

export interface MarcoCaminho {
  chave: string;
  data: Date;
  ano: number;
  titulo: string;
  detalhe: string;
  tipo: 'cerimonia' | 'cargo' | 'comissao' | 'memoria';
  atual: boolean;
}

interface CargoPublico {
  cargo: string;
  gestaoId: string;
  gestaoNome: string;
  dataInicio: Date;
  dataFim: Date | null;
}

export interface TrajetoriaPublica {
  dataIniciacao: Date | null;
  dataElevacao: Date | null;
  dataExaltacao: Date | null;
  cargos: CargoPublico[];
  comissoes: Array<{ nome: string; gestaoNome: string; dataInicio: Date; dataFim: Date | null }>;
}

function comoData(v: Date | string | null | undefined): Date | null {
  if (!v) return null;
  const d = v instanceof Date ? v : new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Linha do tempo do mais recente para o mais antigo. */
export function montarCaminho(
  t: TrajetoriaPublica | null,
  dataIniciacaoCadastro: Date | null,
  dataFalecimento: Date | null,
): MarcoCaminho[] {
  const marcos: MarcoCaminho[] = [];
  const add = (m: Omit<MarcoCaminho, 'ano'>) => marcos.push({ ...m, ano: m.data.getUTCFullYear() });
  const iniciacao = comoData(t?.dataIniciacao ?? dataIniciacaoCadastro);
  if (iniciacao)
    add({ chave: 'iniciacao', data: iniciacao, titulo: 'Iniciação', detalhe: 'Aprendiz Maçom', tipo: 'cerimonia', atual: false });
  const elevacao = comoData(t?.dataElevacao);
  if (elevacao)
    add({ chave: 'elevacao', data: elevacao, titulo: 'Elevação', detalhe: 'Companheiro Maçom', tipo: 'cerimonia', atual: false });
  const exaltacao = comoData(t?.dataExaltacao);
  if (exaltacao)
    add({ chave: 'exaltacao', data: exaltacao, titulo: 'Exaltação', detalhe: 'Mestre Maçom', tipo: 'cerimonia', atual: false });
  for (const [i, c] of (t?.cargos ?? []).entries()) {
    const data = comoData(c.dataInicio);
    if (!data) continue;
    add({
      chave: `cargo-${c.gestaoId}-${i}`,
      data,
      titulo: c.cargo,
      detalhe: c.gestaoNome,
      tipo: 'cargo',
      atual: !c.dataFim && !dataFalecimento,
    });
  }
  for (const [i, c] of (t?.comissoes ?? []).entries()) {
    const data = comoData(c.dataInicio);
    if (!data) continue;
    add({
      chave: `comissao-${i}`,
      data,
      titulo: c.nome,
      detalhe: `Comissão · ${c.gestaoNome}`,
      tipo: 'comissao',
      atual: !c.dataFim && !dataFalecimento,
    });
  }
  const falecimento = comoData(dataFalecimento);
  if (falecimento)
    add({ chave: 'oriente-eterno', data: falecimento, titulo: 'Oriente Eterno', detalhe: 'In Memoriam', tipo: 'memoria', atual: false });
  return marcos.sort((a, b) => b.data.getTime() - a.data.getTime());
}

/** Anos completos de Loja, contados até hoje ou até o falecimento. */
export function anosDeLoja(iniciacao: Date | null, ate: Date): number | null {
  const ini = comoData(iniciacao);
  if (!ini || ini > ate) return null;
  let anos = ate.getUTCFullYear() - ini.getUTCFullYear();
  const antesDoAniversario =
    ate.getUTCMonth() < ini.getUTCMonth() ||
    (ate.getUTCMonth() === ini.getUTCMonth() && ate.getUTCDate() < ini.getUTCDate());
  if (antesDoAniversario) anos -= 1;
  return Math.max(anos, 0);
}

/** Cargos distintos (mesmo cargo na mesma Gestão conta uma vez). */
export function totalDeCargos(cargos: CargoPublico[]): number {
  return new Set(cargos.map((c) => `${c.gestaoId}|${c.cargo}`)).size;
}

function normalizar(v: string | null | undefined): string {
  return (v ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const CERIMONIA: Record<'iniciacao' | 'elevacao' | 'exaltacao', string> = {
  iniciacao: 'Iniciados juntos',
  elevacao: 'Elevados juntos',
  exaltacao: 'Exaltados juntos',
};

export interface DadosDoVisitante {
  memberId: string;
  dataIniciacao: Date | null;
  profissao: string | null;
}

/** Até 3 pontos em comum entre quem vê e o Irmão do perfil. */
export function emComum(
  visitante: DadosDoVisitante | null,
  perfil: {
    memberId: string;
    dataIniciacao: Date | null;
    profissao: string | null;
    irmaosGemeos: Array<{ tipo: 'iniciacao' | 'elevacao' | 'exaltacao'; colegas: Array<{ memberId: string }> }>;
  },
): string[] {
  if (!visitante || visitante.memberId === perfil.memberId) return [];
  const itens: string[] = [];
  const gemeos = perfil.irmaosGemeos.filter((g) =>
    g.colegas.some((c) => c.memberId === visitante.memberId),
  );
  for (const g of gemeos) itens.push(CERIMONIA[g.tipo]);
  const a = comoData(visitante.dataIniciacao);
  const b = comoData(perfil.dataIniciacao);
  if (a && b && a.getUTCFullYear() === b.getUTCFullYear() && !gemeos.some((g) => g.tipo === 'iniciacao'))
    itens.push(`Iniciados em ${b.getUTCFullYear()}`);
  if (normalizar(visitante.profissao) && normalizar(visitante.profissao) === normalizar(perfil.profissao))
    itens.push(`Também ${perfil.profissao}`);
  return itens.slice(0, 3);
}

function escaparVcard(v: string): string {
  return v.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
}

/** vCard 3.0 só com os contatos que o Irmão autorizou. */
export function montarVcard(d: {
  nome: string;
  telefone: string | null;
  whatsapp: string | null;
  email: string | null;
  profissao: string | null;
  empresa: string | null;
}): string | null {
  if (!d.telefone && !d.whatsapp && !d.email) return null;
  const linhas = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${escaparVcard(`Ir. ${d.nome}`)}`];
  if (d.empresa) linhas.push(`ORG:${escaparVcard(d.empresa)}`);
  if (d.profissao) linhas.push(`TITLE:${escaparVcard(d.profissao)}`);
  if (d.telefone) linhas.push(`TEL;TYPE=VOICE:${d.telefone}`);
  if (d.whatsapp && d.whatsapp !== d.telefone) linhas.push(`TEL;TYPE=CELL:${d.whatsapp}`);
  if (d.email) linhas.push(`EMAIL:${d.email}`);
  linhas.push('NOTE:Loja Verdadeira Luz nº 6', 'END:VCARD');
  return linhas.join('\r\n');
}

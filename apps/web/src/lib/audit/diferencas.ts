import { getBoardPositionLabel } from '@vl6/shared';

/**
 * Antes e depois, campo a campo, de um registro da Auditoria. Ignora os
 * campos de controle (datas de criação, quem atualizou etc.).
 */
const CAMPOS_DE_CONTROLE = new Set([
  'id',
  'tenantId',
  'createdAt',
  'createdBy',
  'updatedAt',
  'updatedBy',
  'version',
  'searchTokens',
  'nomeNormalizado',
]);

const ROTULOS: Record<string, string> = {
  nomeCompleto: 'Nome completo',
  nome: 'Nome',
  cim: 'CIM',
  grau: 'Grau',
  situacao: 'Situação',
  email: 'E-mail',
  telefone: 'Telefone',
  celular: 'Celular',
  cidade: 'Cidade',
  endereco: 'Endereço',
  dataNascimento: 'Data de nascimento',
  dataIniciacao: 'Data de iniciação',
  dataElevacao: 'Data de elevação',
  dataExaltacao: 'Data de exaltação',
  lojaIniciacao: 'Loja de iniciação',
  lojaIniciacaoOriente: 'Oriente da Loja de iniciação',
  lojaIniciacaoPotencia: 'Potência da Loja de iniciação',
  dataIngressoLoja: 'Data de ingresso na nossa Loja',
  grauIngresso: 'Grau no ingresso',
  profissao: 'Profissão',
  estadoCivil: 'Estado civil',
  conjuge: 'Cônjuge',
  filhos: 'Filhos',
  titulo: 'Título',
  conteudo: 'Texto',
  status: 'Situação da publicação',
  publicadoEm: 'Publicado em',
  deletedAt: 'Excluído em',
  periodoInicio: 'Início do período',
  periodoFim: 'Fim do período',
  cargo: 'Cargo',
  memberId: 'Irmão',
  descricao: 'Descrição',
  perfisGestao: 'Perfis da Gestão',
  roleId: 'Papel',
  statusConta: 'Situação da conta',
};

export interface Diferenca {
  campo: string;
  rotulo: string;
  antes: string;
  depois: string;
}

function rotuloDe(campo: string): string {
  if (ROTULOS[campo]) return ROTULOS[campo];
  const palavras = campo.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
  return palavras.charAt(0).toUpperCase() + palavras.slice(1);
}

function comoData(v: unknown): Date | null {
  if (v instanceof Date) return v;
  if (v && typeof v === 'object') {
    const o = v as { toDate?: () => Date; _seconds?: number; seconds?: number };
    if (typeof o.toDate === 'function') return o.toDate();
    const s = o._seconds ?? o.seconds;
    if (typeof s === 'number') return new Date(s * 1000);
  }
  return null;
}

const FORMATO_DATA = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

export function mostrarValor(v: unknown): string {
  if (v === null || v === undefined || v === '') return '(vazio)';
  const data = comoData(v);
  if (data) return FORMATO_DATA.format(data);
  if (typeof v === 'boolean') return v ? 'Sim' : 'Não';
  if (typeof v === 'string' || typeof v === 'number') return String(v);
  if (Array.isArray(v)) {
    if (v.length === 0) return '(vazio)';
    return v
      .map((item) =>
        item && typeof item === 'object' && 'nome' in item
          ? String((item as { nome: unknown }).nome)
          : mostrarValor(item),
      )
      .join(', ');
  }
  try {
    return JSON.stringify(v, (_k, val) => {
      const d = comoData(val);
      return d ? FORMATO_DATA.format(d) : val;
    });
  } catch {
    return String(v);
  }
}

function igual(a: unknown, b: unknown): boolean {
  return mostrarValor(a) === mostrarValor(b);
}

export function calcularDiferencas(antes: unknown, depois: unknown): Diferenca[] {
  const a = antes && typeof antes === 'object' ? (antes as Record<string, unknown>) : {};
  const d = depois && typeof depois === 'object' ? (depois as Record<string, unknown>) : {};
  const campos = new Set([...Object.keys(a), ...Object.keys(d)]);
  const lista: Diferenca[] = [];
  for (const campo of campos) {
    if (CAMPOS_DE_CONTROLE.has(campo)) continue;
    if (igual(a[campo], d[campo])) continue;
    lista.push({
      campo,
      rotulo: rotuloDe(campo),
      antes:
        campo === 'cargo' && typeof a[campo] === 'string'
          ? getBoardPositionLabel(a[campo])
          : mostrarValor(a[campo]),
      depois:
        campo === 'cargo' && typeof d[campo] === 'string'
          ? getBoardPositionLabel(d[campo])
          : mostrarValor(d[campo]),
    });
  }
  return lista.sort((x, y) => x.rotulo.localeCompare(y.rotulo, 'pt-BR'));
}

/** Nome legível do registro (para a lista), tirado dos campos mais comuns. */
export function nomeDoRegistro(antes: unknown, depois: unknown): string | null {
  for (const v of [depois, antes]) {
    if (v && typeof v === 'object') {
      const o = v as Record<string, unknown>;
      for (const campo of ['nomeCompleto', 'nome', 'titulo', 'title', 'cargo', 'email']) {
        if (typeof o[campo] === 'string' && o[campo])
          return campo === 'cargo' ? getBoardPositionLabel(String(o[campo])) : String(o[campo]);
      }
    }
  }
  return null;
}
